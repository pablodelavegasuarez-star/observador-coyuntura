import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import type { MainSeries } from "../api/mainSeries";
import { lastMonthOf } from "../format/timeAxis";
import { jsonResponse, pretendApi } from "../test/api";
import { confidenceSeries, mainSeriesOf, noDataSeries } from "../test/examples";

// The drawing has its own tests: here, what it is asked to draw and when.
const { charts } = vi.hoisted(() => ({ charts: [] as string[] }));
vi.mock("./PairChart", () => ({
  default: ({ data, end }: { data: MainSeries; end: number }) => {
    charts.push(`${data.id} ${String(end)}`);
    return (
      <div data-testid="chart">
        {data.id} {end}
      </div>
    );
  },
}));

const { answers, asked, open } = pretendApi();
beforeEach(() => {
  charts.length = 0;
});

const OCTOBER = String(lastMonthOf("2026-10"));
const NOVEMBER = String(lastMonthOf("2026-11"));

function drawn(): (string | null)[] {
  return screen.queryAllByTestId("chart").map((item) => item.textContent);
}

async function visit(address = "/cara-a-cara"): Promise<void> {
  open(address);
  render(<App />);
  await waitForCharts(2);
}

async function waitForCharts(count: number): Promise<void> {
  await vi.waitFor(() => {
    expect(drawn()).toHaveLength(count);
  });
}

function list(name: "Arriba" | "Abajo"): HTMLSelectElement {
  return screen.getByRole("combobox", { name });
}

function pair(): string[] {
  return [list("Arriba").value, list("Abajo").value];
}

function select(name: "Arriba" | "Abajo", value: string): void {
  fireEvent.change(list(name), { target: { value } });
}

function pressed(): (string | null)[] {
  return screen
    .getAllByRole("button", { pressed: true })
    .map((button) => button.textContent);
}

function side(name: string): string {
  return screen.getByRole("article", { name }).textContent;
}

/** Holds the answer of an indicator until it is released. */
function hold(id: string): () => Promise<void> {
  let release = (): void => undefined;
  const answer = new Promise<Response>((resolve) => {
    release = () => {
      resolve(jsonResponse(mainSeriesOf(id)));
    };
  });
  answers[`${id}/main-series`] = () => answer;
  return async () => {
    await act(async () => {
      release();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  };
}

test("opens with the initial pair, and only asks for its two series", async () => {
  await visit();
  expect(pair()).toEqual(["tasa-de-paro", "confianza-del-consumidor"]);
  expect(pressed()).toEqual(["Paro y confianza"]);
  expect([...asked].sort()).toEqual([
    "indicators/consumer-confidence/main-series",
    "indicators/unemployment-rate/main-series",
  ]);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    "Elige dos indicadores y míralos juntos",
  );
  expect(side("Tasa de paro")).toContain(
    "21,2 % (p)(dato provisional)Octubre de 2026, EurostatPorcentaje de la población activa",
  );
  expect(side("Confianza del consumidor")).toContain(
    "−3,4Noviembre de 2026, EurostatSaldo de respuestas",
  );
  // The same axis, up to the most recent of the two.
  expect(drawn()).toEqual([
    `unemployment-rate ${NOVEMBER}`,
    `consumer-confidence ${NOVEMBER}`,
  ]);
  expect(
    screen.getByRole("link", { name: "Tasa de paro" }).getAttribute("href"),
  ).toBe("/indicadores/tasa-de-paro");
});

test("the lists have the 15 indicators by blocks, without the groups", async () => {
  await visit();
  for (const name of ["Arriba", "Abajo"] as const) {
    expect(list(name).options).toHaveLength(15);
    expect(
      [...list(name).querySelectorAll("optgroup")].map(({ label }) => label),
    ).toEqual([
      "Actividad",
      "Empleo",
      "Confianza",
      "Hogares y crédito",
      "Vivienda",
      "Mercados y precios",
    ]);
  }
});

test("a proposed pair is only marked in its own order", async () => {
  await visit("/cara-a-cara?arriba=pib&abajo=tasa-de-paro");
  expect(pair()).toEqual(["pib", "tasa-de-paro"]);
  expect(pressed()).toEqual(["PIB y paro"]);
  select("Arriba", "tasa-de-paro");
  expect(pair()).toEqual(["tasa-de-paro", "pib"]);
  expect(screen.queryAllByRole("button", { pressed: true })).toHaveLength(0);
});

test("choosing the one on the other side swaps them, without asking again", async () => {
  await visit();
  const before = asked.length;
  list("Arriba").focus();
  select("Arriba", "confianza-del-consumidor");
  expect(pair()).toEqual(["confianza-del-consumidor", "tasa-de-paro"]);
  expect(window.location.search).toBe(
    "?arriba=confianza-del-consumidor&abajo=tasa-de-paro",
  );
  expect(drawn()).toEqual([
    `consumer-confidence ${NOVEMBER}`,
    `unemployment-rate ${NOVEMBER}`,
  ]);
  expect(asked).toHaveLength(before);
  expect(document.activeElement).toBe(list("Arriba"));
  expect(window.scrollTo).not.toHaveBeenCalled();
});

test("a proposed pair changes the lists, the charts and the address, and back recovers the previous one", async () => {
  await visit();
  const button = screen.getByRole("button", { name: "Bono y viviendas" });
  button.focus();
  fireEvent.click(button);
  await waitForCharts(2);
  expect(pair()).toEqual(["bono-del-estado", "compraventa-de-viviendas"]);
  expect(window.location.search).toBe(
    "?arriba=bono-del-estado&abajo=compraventa-de-viviendas",
  );
  expect(pressed()).toEqual(["Bono y viviendas"]);
  expect(document.activeElement).toBe(button);
  // Pressing it again adds nothing to the history.
  const length = window.history.length;
  fireEvent.click(button);
  expect(window.history.length).toBe(length);

  act(() => {
    window.history.back();
  });
  await vi.waitFor(() => {
    expect(pair()).toEqual(["tasa-de-paro", "confianza-del-consumidor"]);
  });
  expect(pressed()).toEqual(["Paro y confianza"]);
  expect(drawn()[0]).toBe(`unemployment-rate ${NOVEMBER}`);
  expect(window.scrollTo).not.toHaveBeenCalled();
});

test("the home sales are an average of ours, with its unit and since when", async () => {
  await visit(
    "/cara-a-cara?arriba=bono-del-estado&abajo=compraventa-de-viviendas",
  );
  expect(side("Compraventa de viviendas")).toContain(
    "9057* (calculado por nosotros) (p)(dato provisional) Número de viviendas12 meses hasta octubre de 2026, INEMedia de 12 meses. Datos desde 2007",
  );
  expect(side("Bono a 10 años")).not.toContain("Datos desde");
});

test.each([
  // Published by the source, and provisional.
  ["arriba=pib&abajo=confianza-del-consumidor", false, true],
  ["arriba=pib&abajo=compraventa-de-viviendas", true, true],
  ["arriba=inflacion&abajo=bono-del-estado", false, false],
])(
  "%s only has the notes of its marks",
  async (search, calculated, provisional) => {
    await visit(`/cara-a-cara?${search}`);
    const guide = screen.getByRole("region", {
      name: "Cómo se lee",
    }).textContent;
    expect(guide).toContain(
      "Las franjas son las crisis de 2008, 2012 y 2020, y el punto naranja, el último dato.",
    );
    expect(guide.includes("* Calculado por nosotros")).toBe(calculated);
    expect(guide.includes("(p) Dato provisional")).toBe(provisional);
  },
);

test("says «Sin dato» if the latest period is empty, and does not go back", async () => {
  answers["unemployment-rate/main-series"] = () => jsonResponse(noDataSeries);
  await visit();
  expect(side("Tasa de paro")).toContain("Sin datoOctubre de 2026, Eurostat");
  expect(side("Tasa de paro")).not.toContain("(p)");
});

test("if one fails, the other is seen with its own axis, and it can be asked again", async () => {
  answers["consumer-confidence/main-series"] = () => jsonResponse({}, 503);
  open("/cara-a-cara");
  render(<App />);
  const button = await screen.findByRole("button", {
    name: "Reintentar: Confianza del consumidor",
  });
  await waitForCharts(1);
  expect(drawn()).toEqual([`unemployment-rate ${OCTOBER}`]);

  const release = hold("consumer-confidence");
  fireEvent.click(button);
  expect(drawn()).toEqual([`unemployment-rate ${OCTOBER}`]);
  await release();
  expect(drawn()).toEqual([
    `unemployment-rate ${NOVEMBER}`,
    `consumer-confidence ${NOVEMBER}`,
  ]);
});

test("if both fail, the crises are named without years", async () => {
  answers["unemployment-rate/main-series"] = () => jsonResponse({}, 503);
  answers["consumer-confidence/main-series"] = () => jsonResponse({}, 503);
  open("/cara-a-cara");
  render(<App />);
  expect(
    await screen.findAllByRole("button", { name: /^Reintentar: / }),
  ).toHaveLength(2);
  expect(document.body.textContent).toContain(
    "Las franjas son las crisis, y el punto naranja, el último dato.",
  );
  expect(drawn()).toEqual([]);
});

test("each figure is seen as soon as it arrives, and no chart until both are here", async () => {
  const release = hold("consumer-confidence");
  open("/cara-a-cara");
  render(<App />);
  await vi.waitFor(() => {
    expect(side("Tasa de paro")).toContain("21,2 %");
  });
  expect(charts).toEqual([]);
  await release();
  await waitForCharts(2);
  // Never with another axis.
  expect(new Set(charts)).toEqual(
    new Set([
      `unemployment-rate ${NOVEMBER}`,
      `consumer-confidence ${NOVEMBER}`,
    ]),
  );
});

test("the chart that stays keeps its axis until the new one arrives, and both change once", async () => {
  await visit();
  const release = hold("inflation");
  charts.length = 0;
  select("Abajo", "inflacion");
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(drawn()).toEqual([`unemployment-rate ${NOVEMBER}`]);
  expect(side("Tasa de paro")).toContain("21,2 %");
  await release();
  expect(drawn()).toEqual([
    `unemployment-rate ${OCTOBER}`,
    `inflation ${OCTOBER}`,
  ]);
  const axes = charts
    .filter((chart) => chart.startsWith("unemployment-rate"))
    .filter((chart, index, all) => chart !== all[index - 1]);
  expect(axes).toEqual([
    `unemployment-rate ${NOVEMBER}`,
    `unemployment-rate ${OCTOBER}`,
  ]);
});

test("after changing quickly, the last one chosen is seen, whatever arrives later", async () => {
  await visit();
  const releaseInflation = hold("inflation");
  const releaseBond = hold("ten-year-bond-yield");
  select("Abajo", "inflacion");
  select("Abajo", "bono-del-estado");
  select("Abajo", "pib");
  await vi.waitFor(() => {
    expect(drawn()[1]).toMatch(/^gdp /);
  });
  await releaseBond();
  await releaseInflation();
  expect(pair()).toEqual(["tasa-de-paro", "pib"]);
  expect(drawn()).toEqual([`unemployment-rate ${OCTOBER}`, `gdp ${OCTOBER}`]);
  expect(side("PIB")).toContain("−0,6 %");
});

test("one left before its answer arrives is asked again on coming back, and is seen", async () => {
  await visit();
  const timesAsked = (): number =>
    asked.filter((path) => path === "indicators/inflation/main-series").length;
  hold("inflation");
  select("Abajo", "inflacion");
  select("Abajo", "pib");
  await vi.waitFor(() => {
    expect(drawn()[1]).toMatch(/^gdp /);
  });
  expect(timesAsked()).toBe(1);

  delete answers["inflation/main-series"];
  select("Abajo", "inflacion");
  await vi.waitFor(() => {
    expect(drawn()[1]).toBe(`inflation ${OCTOBER}`);
  });
  expect(timesAsked()).toBe(2);
  expect(screen.queryByRole("button", { name: /^Reintentar/ })).toBeNull();
});

test("a new pair is said aloud, with its figures and without moving the focus", async () => {
  await visit();
  const status = screen
    .getAllByRole("status")
    .find(({ textContent }) => textContent.startsWith("Arriba"));
  expect(status?.textContent).toBe(
    "Arriba, Tasa de paro: 21,2 % (dato provisional), octubre de 2026. Abajo, Confianza del consumidor: −3,4, noviembre de 2026.",
  );
  list("Abajo").focus();
  select("Abajo", "pib");
  await vi.waitFor(() => {
    expect(status?.textContent).toContain(
      "Abajo, PIB: −0,6 % (dato provisional), tercer trimestre de 2026.",
    );
  });
  expect(document.activeElement).toBe(list("Abajo"));
});

test("does not conclude, correlate or judge", async () => {
  await visit();
  expect(confidenceSeries.latest.value).toBeLessThan(0);
  expect(document.body.textContent).not.toMatch(
    /correlaci|coeficiente|\bbuen|\bmal[oa]?\b|mejor|peor/i,
  );
});
