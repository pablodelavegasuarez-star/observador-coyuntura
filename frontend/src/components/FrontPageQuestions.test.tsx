// The questions of the front page (section 4.7 of the specification of the
// screens).
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import App from "../App";
import tokens from "../tokens.css?raw";
import type { FrontPage, Indicator } from "../api/indicator";
import { jsonResponse, pretendApi } from "../test/api";
import {
  exampleOf,
  frontPageExample,
  homeSalesExample,
  monthlyExample,
  quarterlyExample,
} from "../test/examples";
import { addSiteStyles } from "../test/siteStyles";

const { answers, asked, open } = pretendApi();
const SIX = "La economía, en seis preguntas";
const FAILED = "La economía, en preguntas";
const BY_US = "* (calculado por nosotros)";
const PROVISIONAL = " (p)(dato provisional)";

type Question = FrontPage["questions"][number];

function section(name = SIX): HTMLElement {
  return screen.getByRole("region", { name });
}

function plain(element: Element | null | undefined): string {
  return element?.textContent.replace(/\s/g, " ") ?? "";
}

function items(name?: string): HTMLElement[] {
  return within(section(name)).getAllByRole("listitem");
}

function itemOf(question: string): HTMLElement {
  return items().find((item) => plain(item).startsWith(question))!;
}

const figureOf = (question: string): string =>
  plain(itemOf(question).querySelector(".question-figure"));
const sourceOf = (question: string): string =>
  plain(itemOf(question).querySelector(".question-source"));

async function settled(): Promise<void> {
  // The first time, the file of the big chart takes longer.
  await vi.waitFor(
    () => {
      expect(document.body.textContent).not.toContain("Cargando");
    },
    { timeout: 4_000 },
  );
}

async function visit(): Promise<void> {
  open("/");
  render(<App />);
  await settled();
}

function answer(id: string, data: object): void {
  answers[id] = () => jsonResponse(data);
}

function ask(questions: readonly unknown[]): void {
  answer("front-page", { ...frontPageExample, questions });
}

function change(
  value: number | null,
  unit: string,
  flag: string | null = null,
) {
  return { value, unit, calculated: true, flag, percentile: 50 };
}

/** The six with the figures of the order of Pablo, each one different. */
function answerRealFigures(): void {
  const gdp = quarterlyExample;
  answer("gdp", {
    ...gdp,
    yearly_change: { ...gdp.yearly_change, value: 2.7, flag: "p" },
  });
  const monthly = (
    id: string,
    value: number,
    yearly_change: object | null,
    unit: string,
  ): void => {
    const series = monthlyExample.series.slice(0, -1);
    const latest = { ...monthlyExample.latest, value, flag: null };
    answer(id, {
      ...exampleOf(id),
      unit,
      latest,
      series: [...series, latest],
      yearly_change,
    });
  };
  monthly(
    "unemployment-rate",
    10.3,
    change(0.1, "p. p."),
    "% de la población activa",
  );
  monthly("inflation", 4.1, null, "% (tasa interanual)");
  monthly(
    "consumer-confidence",
    -1.1,
    change(0, "puntos"),
    "Saldo de respuestas",
  );
  const sales = {
    ...homeSalesExample.latest,
    value: 52172,
    flag: "Provisional",
  };
  answer("home-sales", {
    ...homeSalesExample,
    latest: sales,
    series: [...homeSalesExample.series.slice(0, -1), sales],
    yearly_change: change(-22.4, "%"),
  });
  const debt = { ...quarterlyExample.latest, value: 41.9, flag: "p" };
  answer("household-debt", {
    ...exampleOf("household-debt"),
    unit: "% del PIB",
    level_decimals: 1,
    latest: debt,
    series: [
      ...quarterlyExample.series
        .slice(0, -1)
        .map((item) => ({ ...item, value: 50 })),
      debt,
    ],
    history_minimum: 41.9,
    history_maximum: 50,
    comparisons: quarterlyExample.comparisons.map((item) => ({
      ...item,
      point: { ...item.point, reference: 50, current: 41.9 },
      average: { ...item.average, reference: 50, current: 43 },
    })),
    yearly_change: change(-1.9, "p. p."),
  });
}

// Case 1.
test("the questions and the answers are those of the API, in its order", async () => {
  await visit();
  const shown = (): string[][] =>
    items().map((item) => [
      plain(item.querySelector("h3")),
      plain(item.querySelector(".answer")),
    ]);
  const sent = frontPageExample.questions.map((item) => [
    item.question,
    item.answer,
  ]);
  expect(sent).toHaveLength(6);
  expect(shown()).toEqual(sent);
});

test("another order and answers that do not fit the figures stay as they come", async () => {
  const questions = [...frontPageExample.questions]
    .reverse()
    .map((item, index) => ({ ...item, answer: `Respuesta ${String(index)}` }));
  ask(questions);
  await visit();
  expect(items().map((item) => plain(item.querySelector("h3")))).toEqual(
    questions.map(({ question }) => question),
  );
  expect(items().map((item) => plain(item.querySelector(".answer")))).toEqual(
    questions.map((item) => item.answer),
  );
});

describe("the two lines of data", () => {
  beforeEach(answerRealFigures);

  // Cases 1, 3, 4, 5 and 12, and the marks of rules P3 and P4.
  test.each([
    [
      "¿Crece la economía?",
      `+2,7 %${PROVISIONAL} en un año`,
      "PIB, tercer trimestre de 2026, Eurostat",
    ],
    [
      "¿Hay más paro?",
      `10,3 %, +0,1 puntos${BY_US} en un año`,
      "Tasa de paro, octubre de 2026, Eurostat",
    ],
    [
      "¿Hay más inflación?",
      "4,1 %; hace un año, 2,2 %",
      "Inflación, octubre de 2026, Eurostat",
    ],
    [
      "¿Se venden más casas?",
      `52.172${PROVISIONAL}, −22,4 %${BY_US}${PROVISIONAL} en un año`,
      "Compraventa de viviendas, octubre de 2026, INE",
    ],
    [
      "¿Pesa más la deuda de las familias?",
      `41,9 % del PIB${PROVISIONAL}, −1,9 puntos${BY_US}${PROVISIONAL} en un año`,
      "Deuda de los hogares, tercer trimestre de 2026, Eurostat",
    ],
    [
      "¿Están más animadas las familias?",
      `−1,1, igual${BY_US} que hace un año`,
      "Confianza del consumidor, octubre de 2026, Eurostat",
    ],
  ])("%s", async (question, figure, source) => {
    await visit();
    expect(figureOf(question)).toBe(figure);
    expect(sourceOf(question)).toBe(source);
  });

  test("only the figure is in bold", async () => {
    await visit();
    const bold = [...section().querySelectorAll(".question-data strong")];
    expect(bold.map(plain)).toEqual([
      "+2,7 %",
      "10,3 %",
      "4,1 %",
      "52.172",
      "41,9 %",
      "−1,1",
    ]);
  });
});

// Case 3.
test("a GDP that does not change is a number, and without one says so", async () => {
  const yearly = (value: number | null): void => {
    answer("gdp", {
      ...quarterlyExample,
      yearly_change: { ...quarterlyExample.yearly_change, value },
    });
  };
  yearly(0);
  await visit();
  expect(figureOf("¿Crece la economía?")).toBe(`0,0 %${PROVISIONAL} en un año`);
  yearly(null);
  fireEvent.click(screen.getByRole("link", { name: "Indicadores" }));
  fireEvent.click(screen.getByRole("link", { name: "Portada" }));
  await settled();
  expect(figureOf("¿Crece la economía?")).toBe("Sin dato");
  expect(sourceOf("¿Crece la economía?")).toBe(
    "PIB, tercer trimestre de 2026, Eurostat",
  );
});

/** Changes one question and leaves the other five. */
function withQuestion(id: string, other: Partial<Question>): Question[] {
  return frontPageExample.questions.map((item) =>
    item.id === id ? { ...item, ...other } : item,
  );
}

// Case 4.
test("without the value of a year ago, that part is not there", async () => {
  ask(
    withQuestion("inflation", {
      year_before: { period: "2025-10", value: null },
    }),
  );
  answer("inflation", { ...exampleOf("inflation"), yearly_change: null });
  await visit();
  expect(figureOf("¿Hay más inflación?")).toBe(`21,2 %${PROVISIONAL}`);
});

// Case 6.
test("without the yearly change there is only the figure", async () => {
  answer("unemployment-rate", {
    ...monthlyExample,
    yearly_change: { ...monthlyExample.yearly_change, value: null },
  });
  await visit();
  expect(figureOf("¿Hay más paro?")).toBe(`21,2 %${PROVISIONAL}`);
});

/** An answer whose last period is empty. The change stays: if the page wrote
    it, it would be seen. */
function withoutLatest(data: Indicator): object {
  const latest = { ...data.latest, value: null, flag: "p" };
  return { ...data, latest, series: [...data.series.slice(0, -1), latest] };
}

// Case 7.
test.each([
  ["¿Hay más paro?", "unemployment-rate", "Tasa de paro"],
  ["¿Hay más inflación?", "inflation", "Inflación"],
])("%s with an empty period says «Sin dato»", async (question, id, name) => {
  const data = exampleOf(id)!;
  answer(id, {
    ...withoutLatest(data),
    ...(id === "inflation" && { yearly_change: null }),
  });
  await visit();
  expect(figureOf(question)).toBe("Sin dato");
  expect(sourceOf(question)).toBe(`${name}, octubre de 2026, Eurostat`);
});

// Case 8.
test.each([
  [5, "La economía, en cinco preguntas"],
  [4, "La economía, en cuatro preguntas"],
  [3, "La economía, en tres preguntas"],
  [2, "La economía, en dos preguntas"],
  [1, "La economía, en una pregunta"],
])("with %d, the title says so", async (count, title) => {
  ask(frontPageExample.questions.slice(0, count));
  await visit();
  expect(items(title)).toHaveLength(count);
});

test("without questions, the section is not there", async () => {
  ask([]);
  await visit();
  expect(document.body.textContent).not.toMatch(/La economía, en/);
  expect(screen.getByText("Lo que se sale de lo normal")).toBeTruthy();
});

// Case 9: the other ones are in frontPage.test.ts.
test("with a question that is not valid, the front page is not available", async () => {
  const [first, ...others] = frontPageExample.questions;
  ask([{ ...first, id: "rents" }, ...others]);
  await visit();
  expect(plain(section(FAILED))).toBe(
    `${FAILED}No disponible.Reintentar: las preguntas`,
  );
});

// Case 10.
test("if the front page fails, the section says so, and retrying keeps the focus", async () => {
  answers["front-page"] = () => jsonResponse({}, 503);
  await visit();
  delete answers["front-page"];
  const button = screen.getByRole("button", {
    name: "Reintentar: las preguntas",
  });
  button.focus();
  fireEvent.click(button);
  const title = screen.getByRole("heading", { name: SIX });
  expect(document.activeElement).toBe(title);
  // The cards that were there are still there.
  expect(plain(document.querySelector(".cards"))).not.toContain("Cargando");
  await settled();
  expect(items()).toHaveLength(6);
  expect(document.activeElement).toBe(title);
});

test("if one indicator fails, only its two lines do, and retrying keeps the focus", async () => {
  answers["household-debt"] = () => jsonResponse({}, 503);
  await visit();
  const question = "¿Pesa más la deuda de las familias?";
  expect(plain(itemOf(question))).toBe(
    `${question}NoNo disponible.Reintentar: Deuda de los hogares`,
  );
  expect(section().querySelectorAll(".question-figure")).toHaveLength(5);
  delete answers["household-debt"];
  const button = within(itemOf(question)).getByRole("button");
  button.focus();
  fireEvent.click(button);
  const title = within(itemOf(question)).getByRole("heading");
  expect(document.activeElement).toBe(title);
  await settled();
  expect(section().querySelectorAll(".question-figure")).toHaveLength(6);
  expect(document.activeElement).toBe(title);
});

test("a question never goes with a figure of an earlier read", async () => {
  // The texts change while the figures are read, and then the GDP fails.
  const times = (path: string): number =>
    asked.filter((item) => item === path).length;
  answers["front-page"] = () =>
    jsonResponse(
      times("front-page") === 1
        ? frontPageExample
        : {
            ...frontPageExample,
            questions: withQuestion("gdp", { answer: "No" }),
          },
    );
  answers.gdp = () =>
    times("indicators/gdp") === 1
      ? jsonResponse(quarterlyExample)
      : jsonResponse({}, 503);
  await visit();
  await vi.waitFor(() => {
    expect(plain(itemOf("¿Crece la economía?"))).toBe(
      "¿Crece la economía?NoNo disponible.Reintentar: PIB",
    );
  });
  // Its card does not say anything about the question.
  expect(plain(document.querySelector(".cards"))).toContain("−0,6 %");
  // On retrying, the figure and the question go together again.
  answer("gdp", quarterlyExample);
  fireEvent.click(within(itemOf("¿Crece la economía?")).getByRole("button"));
  await settled();
  expect(figureOf("¿Crece la economía?")).toContain("−0,6 %");
});

test("and neither after retrying the front page", async () => {
  answers["front-page"] = () => jsonResponse({}, 503);
  await visit();
  delete answers["front-page"];
  answers.gdp = () => jsonResponse({}, 503);
  fireEvent.click(
    screen.getByRole("button", { name: "Reintentar: las preguntas" }),
  );
  await settled();
  expect(plain(itemOf("¿Crece la economía?"))).toContain("No disponible.");
  expect(section().querySelectorAll(".question-figure")).toHaveLength(5);
});

// Case 11.
test("the indicator that opens the front page also has its question", async () => {
  expect(frontPageExample.lead?.id).toBe("inflation");
  await visit();
  expect(
    screen.getByRole("heading", { name: /^La inflación baja al 2,5\s%/ }),
  ).toBeTruthy();
  expect(itemOf("¿Hay más inflación?")).toBeTruthy();
});

// Case 12: the average of the example is 9057.
test("home sales have the figure of the month, not the average", async () => {
  await visit();
  expect(homeSalesExample.comparison_basis).toBe("average");
  expect(figureOf("¿Se venden más casas?")).toMatch(/^8569/);
  expect(plain(section())).not.toContain("9057");
});

// Case 13. The heights were measured in Chrome from 320 to 1440 px with the
// longest answers: the general one, from 640, 896 and 1120 px, and the two
// narrowest phones. Changing the content means measuring again.
test("while it loads, the title and the place of the six are there", () => {
  answers["front-page"] = () => new Promise(() => undefined);
  open("/");
  render(<App />);
  expect(plain(section())).toBe(`${SIX}Cargando…`);
  const removeStyles = addSiteStyles();
  try {
    expect(
      getComputedStyle(section().querySelector(".questions-place")!).minHeight,
    ).toBe("538px");
  } finally {
    removeStyles();
  }
  expect(
    [...tokens.matchAll(/--height-questions:\s*([^;]+);/g)].map(
      ([, value]) => value,
    ),
  ).toEqual([
    "43.5rem",
    "39.25rem",
    "33.625rem",
    "23rem",
    "44.75rem",
    "46.25rem",
  ]);
});

test("with the questions and without their figures, the two lines keep their place", async () => {
  for (const { id } of frontPageExample.questions) {
    answers[id] = () => new Promise(() => undefined);
  }
  open("/");
  render(<App />);
  await vi.waitFor(() => {
    expect(items()).toHaveLength(6);
  });
  const removeStyles = addSiteStyles();
  try {
    for (const item of items()) {
      const data = item.querySelector(".question-data")!;
      expect(plain(data)).toBe("Cargando…");
      expect(getComputedStyle(data).minHeight).toBe("51px");
    }
  } finally {
    removeStyles();
  }
});

// Case 14: a screen reader goes through each item in the order of the page.
test("each question is heard with its answer and its figure, and leads to its page", async () => {
  await visit();
  for (const item of items()) {
    expect(
      [...item.querySelectorAll("h3, .answer, .question-figure, a")].map(
        ({ tagName, className }) => className || tagName,
      ),
    ).toEqual(["H3", "answer", "question-figure", "A"]);
    expect(
      item.querySelector("h3, .answer, a")?.closest("[aria-hidden]"),
    ).toBeNull();
  }
  expect(
    within(section())
      .getAllByRole("link")
      .map((link) => [plain(link), link.getAttribute("href")]),
  ).toEqual([
    ["PIB", "/indicadores/pib"],
    ["Tasa de paro", "/indicadores/tasa-de-paro"],
    ["Inflación", "/indicadores/inflacion"],
    ["Compraventa de viviendas", "/indicadores/compraventa-de-viviendas"],
    ["Deuda de los hogares", "/indicadores/deuda-de-los-hogares"],
    ["Confianza del consumidor", "/indicadores/confianza-del-consumidor"],
  ]);
});

// Case 2, with the styles; that they fit at 320 px is measured in Chrome. And
// nothing judges: all the answers have the same colour.
test("the answers are whole and all of them blue", async () => {
  const texts = [
    "Sí",
    "No",
    "No, sigue igual",
    "Igual",
    "Casi igual",
    "Sin dato",
  ];
  ask(
    frontPageExample.questions.map((item, index) => ({
      ...item,
      answer: texts[index],
    })),
  );
  await visit();
  const removeStyles = addSiteStyles();
  try {
    const shown = items().map((item) => item.querySelector(".answer")!);
    expect(shown.map(plain)).toEqual(texts);
    for (const item of shown) {
      const { color, overflow, whiteSpace } = getComputedStyle(item);
      expect(color).toBe("rgb(29, 58, 102)");
      expect(overflow).not.toBe("hidden");
      expect(whiteSpace).not.toBe("nowrap");
    }
  } finally {
    removeStyles();
  }
});

test("the links are underlined only when the keyboard gets to them", async () => {
  await visit();
  const removeStyles = addSiteStyles();
  try {
    for (const link of within(section()).getAllByRole("link")) {
      const line = (): string => {
        const { textDecorationLine, textDecoration } = getComputedStyle(link);
        return textDecorationLine || textDecoration;
      };
      expect(line()).toMatch(/^none/);
      link.focus();
      expect(line()).toMatch(/^underline/);
    }
  } finally {
    removeStyles();
  }
});
