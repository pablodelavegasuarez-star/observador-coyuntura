import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "../App";
import { FIXED_IDS, INDICATOR_PAGES, pagePath } from "../pages";
import { jsonResponse, pretendApi } from "../test/api";
import {
  exampleOf,
  frontPageExample,
  homeSalesExample,
  noDataExample,
} from "../test/examples";
import { SLOW_NOTICE_MS } from "./Loading";

const { answers, open } = pretendApi();
/** In the four figures and in the cards. */
const ALL_CHARTS = FIXED_IDS.length + INDICATOR_PAGES.length;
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
    "Los 15 indicadores",
    "Cómo leer estos datos",
  ]);
});

test("the header has the period, the change and the three comparisons", async () => {
  await visit();
  const text = screen.getByRole("region", { name: HEADLINE }).textContent;
  expect(text).toContain("Octubre de 2026, Eurostat");
  expect(text).toContain("−0,3 puntos* (calculado por nosotros)");
  expect(text).toContain("Frente al mes anterior");
  expect(text).toContain(
    "1,0 puntos menos* (calculado por nosotros) que justo antes de la crisis de 2008",
  );
  expect(text).toContain("que justo antes de la crisis de 2012");
  // The comparison of averages stays in the page of the indicator.
  expect(text).not.toContain("Con la media");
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
    "No significa que sean buenos ni malos.",
  );
  const links = within(region("Últimas actualizaciones")).getAllByRole("link");
  expect(links.map((link) => link.textContent.replace(/\s/g, " "))).toEqual(
    frontPageExample.latest_updates.map(({ headline }) => headline),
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
    "28 de diciembre de 2026Titular 1Titular 227 de diciembre de 2026Titular 3Titular 4",
  );
});

test("every indicator leads to its page, by blocks", async () => {
  await visit();
  const cards = region("Los 15 indicadores");
  const links = within(cards).getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    INDICATOR_PAGES.map((page) => pagePath(page)),
  );
  expect(
    within(cards)
      .getAllByRole("heading", { level: 3 })
      .map(({ textContent }) => textContent),
  ).toEqual([...new Set(INDICATOR_PAGES.map(({ block }) => block))]);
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

test("each card has the figure and the change of the specification", async () => {
  await visit();
  const [gdp, , , , unemployment] = within(
    region("Los 15 indicadores"),
  ).getAllByRole("listitem");
  // Yearly change, and then the short one.
  expect(gdp?.textContent).toContain("−0,6 % (p)(dato provisional) en un año");
  expect(gdp?.textContent).toContain("−0,9 % en un trimestre (p)");
  // Level, and then the yearly change.
  expect(unemployment?.textContent).toContain("21,2 %");
  expect(unemployment?.textContent).toContain("−3,6 puntos en un año*");
  expect(region("Los 15 indicadores").textContent).toContain(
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
  [0, "0,0 puntos"],
])("the change %d is written with its sign everywhere", async (value, text) => {
  const example = exampleOf("unemployment-rate")!;
  answers["unemployment-rate"] = () =>
    jsonResponse({
      ...example,
      yearly_change: { ...example.yearly_change, value },
    });
  await visit();
  const card = within(region("Los 15 indicadores")).getAllByRole(
    "listitem",
  )[4]!;
  for (const item of [box("Tasa de paro"), card]) {
    const change = within(item).getByText(
      new RegExp(`^${text.replace("+", "\\+")}`),
    );
    expect(change.tagName).toBe("STRONG");
    expect(change.closest("[aria-hidden]")).toBeNull();
  }
  expect(document.querySelector("[data-shape]")).toBeNull();
  expect(document.body.textContent).not.toMatch(/[▲▼△▽↑↓]/);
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

test("if the front page fails, the figures and the 15 are still there", async () => {
  answers["front-page"] = () => jsonResponse({}, 503);
  await visit();
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(screen.getByRole("alert").textContent).toContain(
    "No hemos podido obtener el titular.",
  );
  expect(document.querySelectorAll(".small-chart")).toHaveLength(ALL_CHARTS);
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
  expect(screen.queryByRole("button")).toBeNull();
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
  expect(lead).toContain("Frente al mes anteriorsin dato");
  expect(lead).toContain("Frente a justo antes de la crisis de 2008: sin dato");
  const card = within(region("Los 15 indicadores")).getAllByRole(
    "listitem",
  )[4]!;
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
  expect(
    within(region("Los 15 indicadores")).getAllByRole("link"),
  ).toHaveLength(15);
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
