import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, onTestFinished, test, vi } from "vitest";
import App from "../App";
import { addSiteStyles } from "../test/siteStyles";
import { INDICATOR_PAGES, pagePath } from "../pages";
import { jsonResponse, pretendApi } from "../test/api";
import {
  averageMoments,
  exampleOf,
  monthlyExample,
  monthlyMoments,
  noDataExample,
  noDataMoments,
  quarterlyMoments,
} from "../test/examples";

const { answers, asked, open } = pretendApi();
const MARK = "* (calculado por nosotros)";
const TITLE = "Compara con otro momento";
const UNEMPLOYMENT = "unemployment-rate/moments";

function part(): HTMLElement {
  return screen.getByRole("region", { name: TITLE });
}

async function visit(address = "/indicadores/tasa-de-paro"): Promise<void> {
  open(address);
  render(<App />);
  await screen.findByRole("heading", { name: "Hoy frente a las crisis" });
  await vi.waitFor(() => {
    expect(part().textContent).not.toContain("Cargando");
  });
}

function select(name: string): HTMLSelectElement {
  return within(part()).getByLabelText<HTMLSelectElement>(name);
}

/** Text of the option on screen. */
function chosen(name: string): string | undefined {
  return select(name).selectedOptions[0]?.textContent;
}

function choose(name: string, text: string): void {
  const option = [...select(name).options].find(
    ({ textContent }) => textContent === text,
  );
  fireEvent.change(select(name), { target: { value: option?.value } });
}

function press(name: string): void {
  fireEvent.click(within(part()).getByRole("button", { name }));
}

/** What is seen of the row; null if there is none. */
function row(): {
  name: string | null | undefined;
  difference: string | null | undefined;
  then: string | undefined;
  gap: string | undefined;
  labels: (string | null)[];
} | null {
  const found = part().querySelector(".crisis-row");
  return (
    found && {
      name: found.querySelector(".crisis-name")?.textContent,
      difference: found.querySelector(".crisis-difference")?.textContent,
      then: found.querySelector<HTMLElement>(".distance-then")?.style.left,
      gap: found.querySelector<HTMLElement>(".distance-gap")?.style.width,
      labels: [...found.querySelectorAll(".distance-label")].map(
        ({ textContent }) => textContent,
      ),
    }
  );
}

function heard(): string | null {
  return within(part()).getByRole("status").textContent;
}

function onAPhone(): void {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/** The monthly moments, with another figure in one of them. */
function withMoment(
  period: string,
  change: { value: number | null; difference: number | null },
): typeof monthlyMoments {
  return {
    ...monthlyMoments,
    moments: monthlyMoments.moments.map((item) =>
      item.period === period ? { ...item, ...change } : item,
    ),
  };
}

test.each([
  ["tasa-de-paro", "Mes", "Octubre", "Octubre de 2025", "frente a octubre"],
  [
    "pib",
    "Trimestre",
    "3.er trimestre",
    "3.er trimestre de 2025",
    "frente al 3.er trimestre",
  ],
])(
  "%s starts with a year ago",
  async (slug, label, selected, name, against) => {
    await visit(`/indicadores/${slug}`);
    expect([chosen(label), chosen("Año")]).toEqual([selected, "2025"]);
    expect(row()?.name).toBe(`${name} El momento que has elegido`);
    expect(row()?.difference).toContain(`${against} de 2025`);
    expect(within(part()).queryByLabelText(/^Mes$/) === null).toBe(
      label === "Trimestre",
    );
  },
);

test("choosing the month and the year changes the text, the bar and the difference", async () => {
  await visit();
  const before = row();
  choose("Mes", "Febrero");
  choose("Año", "2013");
  const moment = monthlyMoments.moments.find(
    ({ period }) => period === "2013-02",
  )!;
  const after = row();
  expect(after?.name).toBe("Febrero de 2013 El momento que has elegido");
  expect(after?.difference).toContain("frente a febrero de 2013");
  expect(after?.labels[1]).toBe(
    `Entonces ${String(moment.value).replace(".", ",")} %`,
  );
  expect(after?.then).not.toBe(before?.then);
  expect(after?.gap).not.toBe(before?.gap);
});

test("the row has the scale of the crises", async () => {
  await visit();
  const today = document.querySelectorAll<HTMLElement>(".distance-today");
  expect(today).toHaveLength(4);
  expect(new Set([...today].map(({ style }) => style.left)).size).toBe(1);
});

describe("on a year without that month, the nearest one that is there", () => {
  test("at the end of the list", async () => {
    await visit();
    choose("Mes", "Diciembre");
    expect(row()?.name).toContain("Diciembre de 2025");
    choose("Año", "2026");
    expect([chosen("Mes"), chosen("Año")]).toEqual(["Septiembre", "2026"]);
    expect(row()?.name).toContain("Septiembre de 2026");
    expect(select("Mes").options).toHaveLength(9);
  });

  test("at the start of the list", async () => {
    await visit("/indicadores/compraventa-de-viviendas");
    choose("Mes", "Marzo");
    choose("Año", "2007");
    expect([chosen("Mes"), chosen("Año")]).toEqual(["Diciembre", "2007"]);
    expect(select("Mes").options).toHaveLength(1);
  });
});

test("the highest and the lowest go to their date", async () => {
  await visit();
  press("El más alto");
  expect([chosen("Mes"), chosen("Año")]).toEqual(["Septiembre", "2021"]);
  expect(row()?.name).toContain("Septiembre de 2021");
  press("El más bajo");
  expect([chosen("Mes"), chosen("Año")]).toEqual(["Abril", "2016"]);
  expect(row()?.name).toContain("Abril de 2016");
});

describe("if today is the record", () => {
  const today = { period: "2026-10", is_current: true };

  test.each([
    ["El más alto", "Hoy es el dato más alto desde 2000"],
    ["El más bajo", "Hoy es el dato más bajo desde 2000"],
  ])(
    "«%s» says so with its figure, without a row",
    async (button, sentence) => {
      answers[UNEMPLOYMENT] = () =>
        jsonResponse({ ...monthlyMoments, highest: today, lowest: today });
      await visit();
      press(button);
      expect(part().querySelector(".moment-record")?.textContent).toBe(
        sentence,
      );
      expect(row()).toBeNull();
      const figure = "Octubre de 2026: 21,2\u00a0% de la población activa";
      expect(
        part().querySelector(".moment-record + .moment-record-figure")
          ?.textContent,
      ).toBe(figure);
      expect(heard()).toBe(`${sentence}. ${figure}.`);
      expect([chosen("Mes"), chosen("Año")]).toEqual(["Octubre", "2025"]);

      choose("Año", "2013");
      expect(row()?.name).toContain("Octubre de 2013");
      expect(part().querySelector(".moment-record")).toBeNull();
    },
  );

  test("with averages, it speaks of the average", async () => {
    answers["home-sales/moments"] = () =>
      jsonResponse({ ...averageMoments, highest: today, lowest: today });
    await visit("/indicadores/compraventa-de-viviendas");
    press("El más alto");
    expect(heard()).toBe(
      "La media de los últimos 12 meses es la más alta desde 2007. 12 meses hasta octubre de 2026: 9057 viviendas al mes de media* (calculado por nosotros).",
    );
    press("El más bajo");
    expect(heard()).toBe(
      "La media de los últimos 12 meses es la más baja desde 2007. 12 meses hasta octubre de 2026: 9057 viviendas al mes de media* (calculado por nosotros).",
    );
  });

  test("in quarters, the short name is seen and the whole one is heard", async () => {
    answers["gdp/moments"] = () =>
      jsonResponse({
        ...quarterlyMoments,
        highest: { period: "2026-Q3", is_current: true },
      });
    await visit("/indicadores/pib");
    press("El más alto");
    expect(part().querySelector(".moment-record-figure")?.textContent).toBe(
      "3.er trimestre de 2026: 144.980 millones de euros",
    );
    expect(heard()).toBe(
      "Hoy es el dato más alto desde 2000. Tercer trimestre de 2026: 144.980 millones de euros.",
    );
  });

  test("the year is that of the first figure compared", async () => {
    answers[UNEMPLOYMENT] = () =>
      jsonResponse({
        ...monthlyMoments,
        highest: today,
        moments: monthlyMoments.moments.map((item, index) =>
          index < 12 ? { ...item, value: null, difference: null } : item,
        ),
      });
    await visit();
    press("El más alto");
    expect(heard()).toContain("desde 2001");
  });
});

test.each([
  ["tasa-de-paro", UNEMPLOYMENT, monthlyMoments, "que en octubre de 2025"],
  ["pib", "gdp/moments", quarterlyMoments, "que en el 3.er trimestre de 2025"],
  [
    "compraventa-de-viviendas",
    "home-sales/moments",
    averageMoments,
    "que en los 12 meses hasta octubre de 2025",
  ],
])(
  "without a difference, %s says «Igual»",
  async (slug, address, moments, words) => {
    answers[address] = () =>
      jsonResponse({
        ...moments,
        moments: moments.moments.map((item) => ({ ...item, difference: 0 })),
      });
    await visit(`/indicadores/${slug}`);
    expect(row()?.difference).toBe(`Igual${MARK}${words}`);
  },
);

test("a moment without a figure can be chosen, and has no bar", async () => {
  answers[UNEMPLOYMENT] = () =>
    jsonResponse(withMoment("2013-10", { value: null, difference: null }));
  await visit();
  choose("Año", "2013");
  expect(row()).toEqual({
    name: "Octubre de 2013 El momento que has elegido",
    difference: "Sin dato",
    then: undefined,
    gap: undefined,
    labels: ["Hoy 21,2 %", "Entonces sin dato"],
  });
  expect(heard()).toBe(
    "Octubre de 2013. Hoy, 21,2 %. Entonces, sin dato. Diferencia: sin dato.",
  );
});

test("without the figure of today there is no bar either", async () => {
  answers["unemployment-rate"] = () => jsonResponse(noDataExample);
  answers[UNEMPLOYMENT] = () => jsonResponse(noDataMoments);
  await visit();
  expect(row()).toMatchObject({ difference: "Sin dato", gap: undefined });
  expect(row()?.labels[0]).toBe("Hoy sin dato");
  expect(row()?.then).toBeDefined();
});

test("with an empty list there is nothing to choose", async () => {
  answers[UNEMPLOYMENT] = () =>
    jsonResponse({
      ...monthlyMoments,
      moments: [],
      highest: null,
      lowest: null,
    });
  await visit();
  expect(part().textContent).toBe(
    `${TITLE}No hay otros momentos con los que comparar.`,
  );
  expect(within(part()).queryAllByRole("combobox")).toEqual([]);
  expect(within(part()).queryAllByRole("button")).toEqual([]);
});

test("without records there are dates, but not their buttons", async () => {
  answers[UNEMPLOYMENT] = () =>
    jsonResponse({
      ...noDataMoments,
      highest: null,
      lowest: null,
      moments: noDataMoments.moments.map((item) => ({ ...item, value: null })),
    });
  await visit();
  expect(select("Mes")).toBeDefined();
  expect(within(part()).queryAllByRole("button")).toEqual([]);
});

test("if a year ago is not in the list, starts with the nearest one", async () => {
  answers[UNEMPLOYMENT] = () =>
    jsonResponse({
      ...monthlyMoments,
      moments: monthlyMoments.moments.slice(-3),
      highest: null,
      lowest: null,
    });
  await visit();
  expect(row()?.name).toContain("Julio de 2026");
});

describe("on another group", () => {
  function goTo(name: RegExp): void {
    fireEvent.click(screen.getByRole("link", { name }));
  }

  test("the date stays, with the figures of that group", async () => {
    answers["unemployment-rate-men/moments"] = () =>
      jsonResponse({
        ...withMoment("2013-02", { value: 24.4, difference: -3.2 }),
        id: "unemployment-rate-men",
      });
    await visit();
    choose("Mes", "Febrero");
    choose("Año", "2013");
    goTo(/^Hombres/);
    // Its place is there while it loads.
    expect(part().textContent).toContain("Cargando");
    await within(part()).findByLabelText("Mes");
    expect([chosen("Mes"), chosen("Año")]).toEqual(["Febrero", "2013"]);
    expect(row()?.labels[1]).toBe("Entonces 24,4 %");
    // The group is already read aloud by the header.
    expect(heard()).toBe("");
  });

  test("each group is asked for only once", async () => {
    await visit();
    goTo(/^Hombres/);
    await within(part()).findByLabelText("Mes");
    goTo(/^Total/);
    expect(row()).not.toBeNull();
    expect(asked.filter((path) => path.endsWith("/moments"))).toEqual([
      "indicators/unemployment-rate/moments",
      "indicators/unemployment-rate-men/moments",
    ]);
  });

  test("the sentence of a record gives way to the row", async () => {
    answers[UNEMPLOYMENT] = () =>
      jsonResponse({
        ...monthlyMoments,
        highest: { period: "2026-10", is_current: true },
      });
    await visit();
    press("El más alto");
    goTo(/^Hombres/);
    await within(part()).findByLabelText("Mes");
    expect(row()?.name).toContain("Octubre de 2025");
    goTo(/^Total/);
    expect(row()?.name).toContain("Octubre de 2025");
  });

  test("on a phone it stays unfolded, also while the group loads", async () => {
    onAPhone();
    await visit();
    const fold = (): HTMLDetailsElement =>
      part().querySelector<HTMLDetailsElement>("details")!;
    expect(fold().open).toBe(false);
    fold().open = true;
    fireEvent(fold(), new Event("toggle"));
    goTo(/^Hombres/);
    expect(fold().open).toBe(true);
    await within(part()).findByLabelText("Mes");
    expect(fold().open).toBe(true);
  });

  test("on a phone it is still unfolded when the group itself was late", async () => {
    onAPhone();
    let arrive = (): void => undefined;
    answers["unemployment-rate-men"] = () =>
      new Promise((resolve) => {
        arrive = () => {
          resolve(jsonResponse(exampleOf("unemployment-rate-men")));
        };
      });
    await visit();
    const fold = part().querySelector<HTMLDetailsElement>("details")!;
    fold.open = true;
    fireEvent(fold, new Event("toggle"));
    goTo(/^Hombres/);
    // Without the data of the group, the whole part goes away.
    expect(screen.queryByRole("region", { name: TITLE })).toBeNull();
    arrive();
    await screen.findByRole("region", { name: TITLE });
    expect(part().querySelector("details")?.open).toBe(true);
  });
});

/** The height that the style sheets keep for the content of this part. */
function keptHeight(): number {
  const place = part().querySelector(".moment");
  return place ? parseFloat(getComputedStyle(place).minHeight) : NaN;
}

test("its place is kept while it loads, if it fails and with any content", async () => {
  onTestFinished(addSiteStyles());
  let arrive: (answer: Response) => void = () => undefined;
  answers[UNEMPLOYMENT] = () =>
    new Promise((resolve) => {
      arrive = resolve;
    });
  open("/indicadores/tasa-de-paro");
  render(<App />);
  await screen.findByRole("heading", { name: "Hoy frente a las crisis" });
  expect(part().textContent).toContain("Cargando");
  const kept = keptHeight();
  expect(kept).toBeGreaterThan(0);

  arrive(jsonResponse({}, 503));
  await within(part()).findByText("No disponible.");
  expect(keptHeight()).toBe(kept);

  answers[UNEMPLOYMENT] = () =>
    jsonResponse({
      ...monthlyMoments,
      highest: { period: "2026-10", is_current: true },
    });
  fireEvent.click(within(part()).getByRole("button", { name: /^Reintentar/ }));
  expect(keptHeight()).toBe(kept);
  await within(part()).findByLabelText("Mes");
  expect(keptHeight()).toBe(kept);
  press("El más alto");
  expect(keptHeight()).toBe(kept);
});

test("on a computer it is open", async () => {
  await visit();
  expect(part().querySelector("details")).toBeNull();
});

test("if it fails, only this part says so, and it can be retried", async () => {
  answers[UNEMPLOYMENT] = () => jsonResponse({}, 503);
  await visit();
  expect(part().textContent).toContain("No disponible.");
  expect(document.querySelectorAll(".crisis-rows .distance-gap")).toHaveLength(
    3,
  );
  expect(screen.getByText("Cómo leer este dato")).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();

  delete answers[UNEMPLOYMENT];
  press(`Reintentar: ${TITLE}`);
  expect(part().textContent).toContain("Cargando");
  await within(part()).findByLabelText("Mes");
  expect(row()).not.toBeNull();
});

test.each([
  ["of another indicator", { ...monthlyMoments, id: "inflation" }],
  ["with another measure", { ...monthlyMoments, basis: "average" }],
  ["that is not valid", { ...monthlyMoments, moments: null }],
])("does not show an answer %s", async (_name, body) => {
  answers[UNEMPLOYMENT] = () => jsonResponse(body);
  await visit();
  expect(part().textContent).toContain("No disponible.");
});

test("is asked for after the data of the page", async () => {
  let arrive = (): void => undefined;
  answers.gdp = () =>
    new Promise((resolve) => {
      arrive = () => {
        resolve(jsonResponse(exampleOf("gdp")));
      };
    });
  open("/indicadores/pib");
  render(<App />);
  await act(() => Promise.resolve());
  expect(asked).toEqual(["indicators/gdp"]);
  arrive();
  await screen.findByLabelText("Trimestre");
  expect(asked).toEqual(["indicators/gdp", "indicators/gdp/moments"]);
});

test("a screen reader hears one sentence when choosing, and not on loading", async () => {
  await visit();
  expect(heard()).toBe("");
  const sentences = (): number =>
    part().textContent.split("Hoy, 21,2 %.").length - 1;
  expect(sentences()).toBe(1);
  select("Año").focus();
  choose("Año", "2013");
  const moment = monthlyMoments.moments.find(
    ({ period }) => period === "2013-10",
  )!;
  const words = (value: number): string =>
    Math.abs(value).toFixed(1).replace(".", ",");
  expect(heard()).toBe(
    `Octubre de 2013. Hoy, 21,2 %. Entonces, ${words(moment.value!)} %. ${words(moment.difference!)} puntos ${moment.difference! > 0 ? "más" : "menos"}${MARK} que en octubre de 2013.`,
  );
  expect(sentences()).toBe(1);
  expect(document.activeElement).toBe(select("Año"));
  expect(part().querySelector(".crisis-row")?.ariaHidden).toBe("true");
});

test("on another page it starts again", async () => {
  await visit();
  choose("Año", "2013");
  fireEvent.click(screen.getByRole("link", { name: "Portada" }));
  act(() => {
    window.history.back();
  });
  await screen.findByRole("heading", { name: "Tasa de paro", level: 1 });
  await screen.findByLabelText("Año");
  expect(chosen("Año")).toBe("2025");
});

test.each(INDICATOR_PAGES)("$slug has it", async (page) => {
  await visit(pagePath(page));
  expect(row()).not.toBeNull();
});

test("a value out of the scale of an earlier answer stays on the line", async () => {
  answers["unemployment-rate"] = () =>
    jsonResponse({ ...monthlyExample, history_maximum: 22 });
  await visit();
  press("El más alto");
  expect(row()?.then).toBe("100%");
});
