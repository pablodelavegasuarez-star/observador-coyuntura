import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "../App";
import { BLOCKS, FIXED_IDS, INDICATOR_PAGES, pagePath } from "../pages";
import { jsonResponse, pretendApi } from "../test/api";
import {
  exampleOf,
  frontPageExample,
  homeSalesExample,
  noDataExample,
} from "../test/examples";
import { addSiteStyles } from "../test/siteStyles";
import { SLOW_NOTICE_MS } from "./Loading";

const { answers, asked, open } = pretendApi();
const BLOCKS_TITLE = "Los 15 indicadores, por bloques";
/** In the four figures, in the unusual ones and in the cards of a block. */
const ALL_CHARTS =
  FIXED_IDS.length +
  frontPageExample.unusual.length +
  (BLOCKS[0]?.pages.length ?? 0);
const HEADLINE = /^La inflación baja al 2,5\s%/;

function region(name: string): HTMLElement {
  return screen.getByRole("region", { name });
}

/** Opens the front page and waits until every piece has its answer. */
async function visit(): Promise<void> {
  open("/");
  render(<App />);
  // The first time, the file of the big chart takes longer.
  await vi.waitFor(
    () => {
      expect(document.body.textContent).not.toContain("Cargando");
    },
    { timeout: 4_000 },
  );
}

test("has its five parts in order, and the notes at the end", async () => {
  await visit();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    "La economía española, hoy",
  );
  expect(document.title).toBe(
    "La economía española, hoy · Observador de coyuntura",
  );
  const names = screen
    .getAllByRole("region")
    .map(
      (item) =>
        item.getAttribute("aria-label") ??
        item.querySelector("h2")?.textContent.replace(/\s/g, " "),
    );
  expect(names).toEqual([
    "La inflación baja al 2,5 % en noviembre de 2026",
    "Cuatro cifras de la economía",
    "Lo que se sale de lo normal",
    "Últimas actualizaciones",
    BLOCKS_TITLE,
    "Cómo leer estos datos",
  ]);
});

// Section 4: only a screen reader finds it.
test("the title of the page is there and cannot be seen", async () => {
  const removeStyles = addSiteStyles();
  try {
    await visit();
    const title = screen.getByRole("heading", { level: 1 });
    expect(title.textContent).toBe("La economía española, hoy");
    const { position, width, height, overflow, clipPath, display } =
      getComputedStyle(title);
    expect({ position, width, height, overflow, clipPath }).toEqual({
      position: "absolute",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      clipPath: "inset(50%)",
    });
    // Hidden like this, a screen reader would not find it either.
    expect(display).not.toBe("none");
  } finally {
    removeStyles();
  }
});

test("the names and the headlines of the updates are not underlined, the other links are", async () => {
  const removeStyles = addSiteStyles();
  try {
    await visit();
    const line = (link: Element): string =>
      getComputedStyle(link).textDecorationLine ||
      getComputedStyle(link).textDecoration;
    const plain = [
      ...document.querySelectorAll("li h3 a"),
      ...within(region("Últimas actualizaciones")).getAllByRole("link"),
    ];
    expect(plain.length).toBeGreaterThan(ACTIVITY.length + FIXED_IDS.length);
    for (const link of plain) {
      expect(line(link)).toMatch(/^none/);
    }
    const all = screen.getByRole("link", { name: "Ver todos en una página" });
    expect(line(all)).not.toMatch(/^none/);
  } finally {
    removeStyles();
  }
});

test("the names and the headlines of the updates are underlined when the keyboard gets to them", async () => {
  const removeStyles = addSiteStyles();
  try {
    await visit();
    const updates = within(region("Últimas actualizaciones")).getAllByRole(
      "link",
    );
    const names = [...document.querySelectorAll<HTMLElement>("li h3 a")];
    expect(updates.length).toBeGreaterThan(0);
    expect(names.length).toBeGreaterThan(FIXED_IDS.length);
    for (const link of [...names, ...updates]) {
      act(() => {
        link.focus();
      });
      expect(link.matches(":focus-visible")).toBe(true);
      const { textDecoration, textDecorationLine } = getComputedStyle(link);
      expect(textDecorationLine || textDecoration).toMatch(/^underline/);
    }
  } finally {
    removeStyles();
  }
});

// Section 4: the period is not the main thing of the header.
test("the line of the latest data is of the secondary colour", async () => {
  const removeStyles = addSiteStyles();
  try {
    await visit();
    const line = screen.getByText(/^Último dato:/);
    expect(getComputedStyle(line).color).toBe("rgb(92, 75, 71)");
  } finally {
    removeStyles();
  }
});

test("the header has the period, the change and the three comparisons", async () => {
  await visit();
  const text = screen.getByRole("region", { name: HEADLINE }).textContent;
  expect(text).toContain("Último dato: octubre de 2026, Eurostat");
  expect(text).toContain(
    "−0,3 puntos* (calculado por nosotros) (p)(dato provisional) frente al mes anterior",
  );
  expect(document.querySelector(".change-box")).toBeNull();
  expect(text).toContain(
    "−1,0 puntos* (calculado por nosotros) frente a justo antes de la crisis de 2008",
  );
  expect(text).toContain("frente a justo antes de la crisis de 2012");
  // The comparison of averages stays in the page of the indicator.
  expect(text).not.toContain("Con la media");
});

const AVERAGES_LINE =
  "Comparamos medias de 12 meses, porque las ventas varían mucho de un mes a otro.";

test("when home sales open it, the three comparisons are of averages, and it says so", async () => {
  answers["front-page"] = () =>
    jsonResponse({
      lead: {
        id: "home-sales",
        headline: "Las ventas de viviendas suben un 11,7 % en un año",
        change: "yearly_change",
      },
      unusual: [],
      latest_updates: [
        {
          id: "home-sales",
          headline: "Las ventas de viviendas suben un 11,7 % en un año",
          first_captured_on: "2026-12-28",
        },
      ],
    });
  await visit();
  const lead = region("Las ventas de viviendas suben un 11,7\u00a0% en un año");
  expect(
    [...lead.querySelectorAll(".lead-comparisons strong")].map(
      ({ textContent }) => textContent,
    ),
  ).toEqual(
    ["−20,7 %", "−24,7 %", "−27,2 %"].map(
      (text) => `${text}* (calculado por nosotros)`,
    ),
  );
  // The change over them is still that of the month.
  expect(lead.querySelector(".lead-change")?.textContent).toContain("+11,7 %");
  expect(lead.querySelector(".lead-comparisons + p")?.textContent).toBe(
    AVERAGES_LINE,
  );
});

test("with any other indicator that line is not there", async () => {
  await visit();
  expect(document.body.textContent).not.toContain("Comparamos medias");
});

test("does not ask for the moments of any indicator", async () => {
  await visit();
  expect(asked.length).toBeGreaterThan(INDICATOR_PAGES.length);
  expect(asked.filter((path) => path.includes("moments"))).toEqual([]);
});

test("the notes name the three crises and warn about the reference of 2012", async () => {
  await visit();
  const text = region("Cómo leer estos datos").textContent;
  expect(text).toContain(
    "Las franjas señalan las crisis de 2008, 2012 y 2020.",
  );
  expect(text).toContain(
    "La referencia de la crisis de 2012 ya estaba afectada por la crisis de 2008.",
  );
});

test("shows the texts of the API and its order, without choosing", async () => {
  await visit();
  const unusual = region("Lo que se sale de lo normal");
  const items = within(unusual).getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(items[0]?.textContent).toContain("Compraventa de viviendas");
  expect(items[0]?.textContent).toMatch(/\+11,7 % en un año\*/);
  expect(items[0]?.textContent).toContain("Ninguna bajada mayor desde 2008");
  // The sentences that explain go in italics.
  expect(items[0]?.querySelector(".explanation")?.textContent).toBe(
    "Ninguna bajada mayor desde 2008",
  );
  expect(unusual.textContent).toContain(
    "Los cambios menos habituales en su propia historia. No significa que sean buenos ni malos.",
  );
  const links = within(region("Últimas actualizaciones")).getAllByRole("link");
  expect(links.map((link) => link.textContent.replace(/\s/g, " "))).toEqual(
    // All but the one that opens the front page.
    frontPageExample.latest_updates.slice(1).map(({ headline }) => headline),
  );
});

test("the updates say each day once, over its headlines, in the order of the API", async () => {
  const days = ["2026-12-28", "2026-12-28", "2026-12-27", "2026-12-27"];
  const ids = ["inflation", "home-sales", "gdp", "household-debt"];
  answers["front-page"] = () =>
    jsonResponse({
      ...frontPageExample,
      latest_updates: ids.map((id, index) => ({
        id,
        headline: `Titular ${String(index + 1)}`,
        first_captured_on: days[index],
      })),
    });
  await visit();
  const updates = region("Últimas actualizaciones");
  expect(
    within(updates)
      .getAllByRole("heading", { level: 3 })
      .map(({ textContent }) => textContent),
  ).toEqual(["28 de diciembre de 2026", "27 de diciembre de 2026"]);
  expect(updates.textContent).toContain(
    "28 de diciembre de 2026Titular 227 de diciembre de 2026Titular 3Titular 4",
  );
});

/** Names of the cards, in order. */
function cardNames(): (string | null)[] {
  return within(region(BLOCKS_TITLE))
    .getAllByRole("heading", { level: 3 })
    .map(({ textContent }) => textContent);
}

/** Each button of the blocks and whether it is the chosen one. */
function blockButtons(): (string | null)[][] {
  return within(screen.getByRole("group", { name: "Bloque" }))
    .getAllByRole("button")
    .map((item) => [item.textContent, item.getAttribute("aria-pressed")]);
}

const ACTIVITY = [
  "PIB",
  "Producción industrial",
  "Bienes de equipo",
  "Consumo de los hogares",
];

test("starts with the first block, and a screen reader hears which one it is", async () => {
  await visit();
  expect(blockButtons()).toEqual([
    ["Actividad", "true"],
    ["Empleo", "false"],
    ["Confianza", "false"],
    ["Hogares y crédito", "false"],
    ["Vivienda", "false"],
    ["Mercados y precios", "false"],
  ]);
  expect(cardNames()).toEqual(ACTIVITY);
  expect(
    within(region(BLOCKS_TITLE)).getByRole("list", { name: "Actividad" }),
  ).toBeTruthy();
  expect(region(BLOCKS_TITLE).textContent).not.toContain("Lo que produce");
});

test("each button shows all the cards of its block, also the four fixed ones", async () => {
  await visit();
  const address = window.location.href;
  for (const { name, pages } of BLOCKS) {
    const button = screen.getByRole("button", { name });
    fireEvent.click(button);
    expect(cardNames()).toEqual(pages.map((page) => page.name));
    expect(blockButtons().filter(([, chosen]) => chosen === "true")).toEqual([
      [name, "true"],
    ]);
  }
  // The choice does not go in the address.
  expect(window.location.href).toBe(address);
});

test("on coming back, it starts again with the first block", async () => {
  await visit();
  fireEvent.click(screen.getByRole("button", { name: "Vivienda" }));
  expect(cardNames()).toEqual(["Compraventa de viviendas"]);
  fireEvent.click(
    screen.getByRole("link", { name: "Ver todos en una página" }),
  );
  expect(window.location.pathname).toBe("/indicadores");
  fireEvent.click(screen.getByRole("link", { name: "Portada" }));
  expect(blockButtons()[0]).toEqual(["Actividad", "true"]);
  expect(cardNames()).toEqual(ACTIVITY);
});

test("the four figures lead to their pages", async () => {
  await visit();
  expect(
    within(region("Cuatro cifras de la economía"))
      .getAllByRole("link")
      .map((link) => link.getAttribute("href")),
  ).toEqual(
    FIXED_IDS.map((id) =>
      pagePath(INDICATOR_PAGES.find((page) => page.id === id)!),
    ),
  );
});

test("on a phone, how to read the data is folded, and on a computer it is not", async () => {
  await visit();
  const title = "Cómo leer estos datos";
  expect(region(title).querySelector("details")).toBeNull();
  cleanup();
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  await visit();
  const details = region(title).querySelector("details");
  expect(details?.open).toBe(false);
  expect(details?.querySelector("summary")?.textContent).toBe(title);
  expect(details?.textContent).toContain("Dato provisional");
});

/** The card of an indicator, with its block chosen. */
function cardOf(name: string, block: string): HTMLElement {
  fireEvent.click(screen.getByRole("button", { name: block }));
  return within(region(BLOCKS_TITLE))
    .getAllByRole("listitem")
    .find((item) => item.querySelector("h3")?.textContent === name)!;
}

test("each card has the figure and the change of the specification", async () => {
  await visit();
  // Yearly change, and then the short one.
  const gdp = cardOf("PIB", "Actividad");
  expect(gdp.textContent).toContain("−0,6 % (p)(dato provisional) en un año");
  expect(gdp.textContent).toContain("−0,9 % en un trimestre (p)");
  // Level, and then the yearly change.
  const unemployment = cardOf("Tasa de paro", "Empleo");
  expect(unemployment.textContent).toContain("21,2 %");
  expect(unemployment.textContent).toContain("−3,6 puntos en un año*");
  expect(cardOf("Compraventa de viviendas", "Vivienda").textContent).toContain(
    `${homeSalesExample.source.name}. Datos desde 2007`,
  );
});

/** Text of one of the four boxes. */
function box(name: string): HTMLElement {
  const boxes = within(region("Cuatro cifras de la economía"));
  return boxes
    .getAllByRole("listitem")
    .find((item) => item.querySelector("h3")?.textContent === name)!;
}

test("each box has its unit as the API sends it, and the change of its card", async () => {
  await visit();
  // Yearly change, and then the short one, both published by the source.
  expect(box("PIB").textContent).toBe(
    "PIB−0,6 % (p)(dato provisional) en un año−0,9 % (p)(dato provisional) en un trimestreTercer trimestre de 2026, Eurostat",
  );
  // Level, and then the yearly change, calculated with a provisional level.
  expect(box("Tasa de paro").textContent).toBe(
    "Tasa de paro21,2 % (p)(dato provisional) de la población activa−3,6 puntos* (calculado por nosotros) (p)(dato provisional) en un añoOctubre de 2026, Eurostat",
  );
});

// Rule P15: the sign, and no triangles or other symbols of direction.
test.each([
  [0.1, "+0,1 puntos"],
  [-0.8, "−0,8 puntos"],
  [0, "Igual"],
])(
  "the change %d is written with its sign, or «Igual», everywhere",
  async (value, text) => {
    const example = exampleOf("unemployment-rate")!;
    answers["unemployment-rate"] = () =>
      jsonResponse({
        ...example,
        yearly_change: { ...example.yearly_change, value },
      });
    await visit();
    const card = cardOf("Tasa de paro", "Empleo");
    for (const item of [box("Tasa de paro"), card]) {
      const change = within(item).getByText(
        new RegExp(`^${text.replace("+", "\\+")}`),
      );
      expect(change.tagName).toBe("STRONG");
      expect(change.className).toBe("change-value");
      expect(change.closest("[aria-hidden]")).toBeNull();
    }
    expect(document.querySelector("[data-shape]")).toBeNull();
    expect(document.body.textContent).not.toMatch(/[▲▼△▽↑↓]/);
  },
);

/** The answer of an indicator with its changes and differences at 0,0. */
function still(id: string): object {
  const example = exampleOf(id)!;
  const zero = <T extends object>(change: T | null): T | null =>
    change && { ...change, value: 0 };
  return {
    ...example,
    ...(example.frequency === "M"
      ? { monthly_change: zero(example.monthly_change) }
      : { quarterly_change: zero(example.quarterly_change) }),
    yearly_change: zero(example.yearly_change),
    comparisons: example.comparisons.map((item) => ({
      ...item,
      point: { ...item.point, difference: 0 },
    })),
  };
}

const IGUAL = "Igual* (calculado por nosotros) (p)(dato provisional)";

// Rule P15: 0,0 is written "Igual", but not in the main figure.
test("without a change says «Igual», in the figures, the cards and the rows", async () => {
  for (const { id } of INDICATOR_PAGES) {
    answers[id] = () => jsonResponse(still(id));
  }
  await visit();
  expect(box("Tasa de paro").textContent).toContain(
    `de la población activa${IGUAL} que hace un año`,
  );
  expect(cardOf("Tasa de paro", "Empleo").textContent).toContain(
    `${IGUAL} que hace un año`,
  );
  for (const gdp of [box("PIB"), cardOf("PIB", "Actividad")]) {
    // The main figure is a number; its change, published by the source.
    expect(gdp.textContent).toMatch(/^PIB0,0 % /);
    expect(gdp.textContent).toContain(
      "Igual (p)(dato provisional) que hace un trimestre",
    );
  }
  expect(cardOf("Producción industrial", "Actividad").textContent).toContain(
    "que hace un mes",
  );
  expect(region("Lo que se sale de lo normal").textContent).toContain(
    `${IGUAL} que hace un año`,
  );
});

test.each([
  ["monthly_change", "inflation", "que el mes anterior"],
  ["quarterly_change", "gdp", "que el trimestre anterior"],
  ["yearly_change", "inflation", "que hace un año"],
])("the header says «Igual» with its %s", async (change, id, term) => {
  answers["front-page"] = () =>
    jsonResponse({
      ...frontPageExample,
      lead: { ...frontPageExample.lead, id, change },
      latest_updates: [{ ...frontPageExample.latest_updates[0], id }],
    });
  answers[id] = () => jsonResponse(still(id));
  await visit();
  const lead = screen.getByRole("region", { name: HEADLINE });
  expect(lead.querySelector(".lead-change")?.textContent).toMatch(
    new RegExp(`^Igual.* ${term}$`),
  );
  expect(
    [...lead.querySelectorAll("li")].map(({ textContent }) => textContent),
  ).toEqual(
    ["2008", "2012", "2020"].map(
      (year) =>
        `Igual* (calculado por nosotros) que justo antes de la crisis de ${year}`,
    ),
  );
});

test("the name of a crisis does not get separated from its year", async () => {
  await visit();
  const lead = screen.getByRole("region", { name: HEADLINE });
  expect(
    [...lead.querySelectorAll("li .unbroken")].map((item) => item.textContent),
  ).toEqual(["crisis de 2008", "crisis de 2012", "crisis de 2020"]);
});

test("a box without a latest value says so, without a dot", async () => {
  answers["unemployment-rate"] = () => jsonResponse(noDataExample);
  await visit();
  const item = box("Tasa de paro");
  expect(item.textContent).toContain(
    "sin dato de la población activasin dato en un año",
  );
  expect(item.querySelector(".today-dot")).toBeNull();
});

test("if the front page fails, the figures and the cards are still there", async () => {
  answers["front-page"] = () => jsonResponse({}, 503);
  await visit();
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(screen.getByRole("alert").textContent).toContain(
    "No hemos podido obtener el titular.",
  );
  // Without the unusual ones, which come in that answer.
  expect(document.querySelectorAll(".small-chart")).toHaveLength(
    ALL_CHARTS - frontPageExample.unusual.length,
  );
  expect(region("Cuatro cifras de la economía").textContent).toContain(
    "21,2 %",
  );

  delete answers["front-page"];
  fireEvent.click(
    screen.getByRole("button", { name: "Reintentar: el titular" }),
  );
  await screen.findByRole("heading", { name: HEADLINE });
  expect(region("Últimas actualizaciones").textContent).not.toContain(
    "No disponible",
  );
});

test("if an indicator fails, only its pieces do, and it can be retried", async () => {
  answers.gdp = () => jsonResponse({}, 503);
  await visit();
  expect(screen.queryByRole("alert")).toBeNull();
  // Its card says so, and the others of its block are there.
  const failed = cardOf("PIB", "Actividad");
  expect(failed.textContent).toBe("PIBNo disponible.Reintentar: PIB");
  expect(cardNames()).toEqual(ACTIVITY);
  const buttons = screen.getAllByRole("button", { name: "Reintentar: PIB" });
  // In the four figures and in the cards.
  expect(buttons).toHaveLength(2);
  expect(document.querySelectorAll(".small-chart")).toHaveLength(
    ALL_CHARTS - 2,
  );
  delete answers.gdp;
  fireEvent.click(buttons[0]!);
  await vi.waitFor(() => {
    expect(document.querySelectorAll(".small-chart")).toHaveLength(ALL_CHARTS);
  });
  expect(screen.queryByRole("button", { name: /^Reintentar/ })).toBeNull();
});

test("if the one that opens fails, its headline is still there", async () => {
  answers.inflation = () => jsonResponse({}, 503);
  await visit();
  const lead = screen.getByRole("region", { name: HEADLINE });
  expect(lead.textContent).toContain("No disponible.");
  expect(lead.textContent).not.toMatch(/undefined|null/);
});

test("says «sin dato» instead of zero", async () => {
  answers["unemployment-rate"] = () => jsonResponse(noDataExample);
  answers.inflation = () =>
    jsonResponse({ ...exampleOf("inflation"), ...dataOf(noDataExample) });
  await visit();
  const lead = screen.getByRole("region", { name: HEADLINE }).textContent;
  expect(lead).toContain("sin dato frente al mes anterior");
  expect(lead).toContain("Frente a justo antes de la crisis de 2008: sin dato");
  const card = cardOf("Tasa de paro", "Empleo");
  expect(card.textContent).toContain("sin dato de la población activa");
  expect(card.textContent).toContain("sin dato en un año");
  // Without today's value there is no dot of today.
  expect(card.querySelector(".today-dot")).toBeNull();
  expect(document.body.textContent).not.toMatch(/null|NaN/);
});

function dataOf(example: typeof noDataExample): object {
  const { latest, series, monthly_change, yearly_change, comparisons } =
    example;
  return { latest, series, monthly_change, yearly_change, comparisons };
}

test("without anything to highlight, says so", async () => {
  answers["front-page"] = () =>
    jsonResponse({ lead: null, unusual: [], latest_updates: [] });
  await visit();
  expect(document.body.textContent).toContain("Titular: sin dato.");
  expect(region("Últimas actualizaciones").textContent).toContain("Sin dato.");
});

test("while it loads, the names are there and one notice explains why", async () => {
  vi.useFakeTimers();
  for (const id of ["front-page", ...INDICATOR_PAGES.map((page) => page.id)]) {
    answers[id] = () => new Promise(() => undefined);
  }
  open("/");
  render(<App />);
  expect(cardNames()).toEqual(ACTIVITY);
  await act(() => vi.advanceTimersByTimeAsync(SLOW_NOTICE_MS));
  expect(screen.getAllByRole("status")).toHaveLength(1);
  expect(screen.getByRole("status").textContent).toContain(
    "alrededor de un minuto",
  );
});

test("the navigation goes to the front page and back", async () => {
  open("/indicadores");
  render(<App />);
  fireEvent.click(screen.getByRole("link", { name: "Portada" }));
  const heading = screen.getByRole("heading", { level: 1 });
  expect(heading.textContent).toBe("La economía española, hoy");
  expect(document.activeElement).toBe(heading);
  await screen.findByRole("heading", { name: HEADLINE });
});
