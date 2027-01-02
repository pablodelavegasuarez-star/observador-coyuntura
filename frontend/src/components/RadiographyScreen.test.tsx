// The cases of section 12 of docs/diseno/especificacion-pantallas.md.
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
import { TIME_LIMIT_MS } from "../api/loadAnswer";
import type { SituationResponse } from "../api/schema";
import { LONGEST_RADIOGRAPHY_SUMMARY } from "../format/radiographyTexts";
import { INDICATOR_PAGES, pagePath } from "../pages";
import { jsonResponse, pretendApi } from "../test/api";
import { situationExample } from "../test/examples";

const { answers, asked, open } = pretendApi();

/** Changes the example before the page asks for it. */
function answerWith(change: (data: SituationResponse) => void): void {
  const data = structuredClone(situationExample) as SituationResponse;
  change(data);
  answers.situation = () => jsonResponse(data);
}

async function visit(): Promise<void> {
  open("/radiografia");
  render(<App />);
  await screen.findByRole("list", { name: "Indicadores" });
}

const rows = (): HTMLElement[] =>
  within(screen.getByRole("list", { name: "Indicadores" })).getAllByRole(
    "listitem",
  );
/** The grade of its class: null for a gap. */
const gradeOf = (element: Element | null | undefined): number | null => {
  const found = /(?:^| )(?:grade-([1-6])|no-grade)(?: |$)/.exec(
    element?.getAttribute("class") ?? "",
  );
  if (!found) {
    throw new Error("Without a grade");
  }
  return found[1] === undefined ? null : Number(found[1]);
};
const stripOf = (row: Element | undefined): SVGRectElement[] => [
  ...(row?.querySelectorAll<SVGRectElement>(".grade-strip rect") ?? []),
];
const todayOf = (row: Element | undefined): Element | null =>
  row?.querySelector(".rows-state .grade-box") ?? null;
const summary = (): string | null | undefined =>
  document
    .querySelector(".situation-summary > [role=status]")
    ?.textContent?.replaceAll("\u00a0", " ");

const { today, quarters, indicators, grades } = situationExample;

// Cases 1 and 5: in this example, today is not the last quarter.
test("a row per indicator and a colour per quarter, as they come", async () => {
  await visit();
  expect(asked).toEqual(["situation"]);
  expect(rows()).toHaveLength(indicators.length);
  for (const [index, row] of rows().entries()) {
    expect(row.querySelector("a")?.textContent).toBe(indicators[index]!.name);
    expect(stripOf(row).map(gradeOf)).toEqual(
      quarters.map((quarter) => quarter.indicators[index]!.grade),
    );
    expect(gradeOf(todayOf(row))).toBe(today.indicators[index]!.grade);
  }
  expect(document.title).toBe("Radiografía · Observador de coyuntura");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    "Las crisis se ven de un vistazo",
  );
});

test("each quarter takes the same, and goes on under the next ones", async () => {
  await visit();
  const strip = stripOf(rows()[0]);
  expect(strip).toHaveLength(107);
  for (const [index, rect] of strip.entries()) {
    expect(rect.getAttribute("x")).toBe(String(index));
    expect(rect.getAttribute("width")).toBe(String(107 - index));
  }
  expect(document.querySelector(".grade-strip")?.getAttribute("viewBox")).toBe(
    "0 0 107 1",
  );
});

// Case 2. The colour of each class is in tokens.test.ts.
test("the six grades are the same in the legend, the row and today", async () => {
  answerWith((data) => {
    for (const [index, { grade, text }] of data.grades.entries()) {
      Object.assign(data.today.indicators[index]!, { grade, grade_text: text });
      data.quarters[index]!.indicators[0]!.grade = grade;
    }
  });
  await visit();
  const legend = within(
    screen.getByRole("list", { name: "Colores" }),
  ).getAllByRole("listitem");
  expect(legend.map((item) => item.textContent)).toEqual(
    grades.map(({ text }) => text),
  );
  const all = [1, 2, 3, 4, 5, 6];
  expect(
    legend.map((item) => gradeOf(item.querySelector(".grade-box"))),
  ).toEqual(all);
  expect(rows().slice(0, 6).map(todayOf).map(gradeOf)).toEqual(all);
  expect(stripOf(rows()[0]).slice(0, 6).map(gradeOf)).toEqual(all);
});

// Case 3.
test("a quarter without a grade is a gap, and the others stay", async () => {
  await visit();
  const before = stripOf(rows()[2]).map((rect) => rect.outerHTML);
  cleanup();
  answerWith((data) => {
    Object.assign(data.quarters[50]!.indicators[2]!, {
      position: null,
      grade: null,
    });
  });
  await visit();
  const after = stripOf(rows()[2]);
  expect(gradeOf(after[50])).toBeNull();
  expect(after[50]!.getAttribute("x")).toBe("50");
  const others = (_item: unknown, index: number): boolean => index !== 50;
  expect(after.map((rect) => rect.outerHTML).filter(others)).toEqual(
    before.filter(others),
  );
});

// Case 4.
test("without a grade today, «Sin dato» and no colour", async () => {
  answerWith((data) => {
    Object.assign(data.today.indicators[0]!, {
      value: null,
      position: null,
      position_year_before: null,
      position_change: null,
      is_good: null,
      trend: null,
      grade: null,
      grade_text: null,
    });
  });
  await visit();
  expect(rows()[0]!.textContent).toBe("PIB: hoy, sin dato");
  expect(todayOf(rows()[0])).toBeNull();
  expect(stripOf(rows()[0])).toHaveLength(107);
});

// Case 6. That they are in the same vertical is measured in Chrome.
test("the line of a crisis covers its quarters whole", async () => {
  await visit();
  const crises = [...document.querySelectorAll<HTMLElement>(".rows-crisis")];
  expect(crises.map((item) => item.textContent)).toEqual([
    "2008",
    "2012",
    "2020",
  ]);
  const places = crises.map(({ style }) => [
    (parseFloat(style.left) / 100) * 107,
    (parseFloat(style.width) / 100) * 107,
  ]);
  // 2008-Q3 to 2009-Q4, 2011-Q1 to 2013-Q2, and 2020-Q1 and Q2.
  for (const [index, [from, size]] of [
    [34, 6],
    [44, 10],
    [80, 2],
  ].entries()) {
    expect(places[index]![0]).toBeCloseTo(from!, 3);
    expect(places[index]![1]).toBeCloseTo(size!, 3);
  }
});

test("each year is at its first quarter", async () => {
  await visit();
  const years = [
    ...document.querySelectorAll<HTMLElement>(".rows-years .rows-scale span"),
  ];
  expect(years.map((item) => item.textContent)).toEqual([
    "2000",
    "2005",
    "2010",
    "2015",
    "2020",
    "2025",
  ]);
  for (const [index, { style }] of years.entries()) {
    expect((parseFloat(style.left) / 100) * 107).toBeCloseTo(index * 20, 3);
  }
});

const YEARS_TEXT =
  "En 2009, 2011 y 2012 hubo trimestres sin un solo indicador en su mitad buena.";

/** As the published data: none of the 11 doing well in some quarters. */
function noneGoodIn(data: SituationResponse, periods: string[]): void {
  for (const period of periods) {
    const quarter = data.quarters.find((item) => item.period === period);
    Object.assign(quarter!.counts, { good: 0, bad: 11, with_position: 11 });
  }
}
const REAL = ["2009-Q1", "2009-Q2", "2009-Q3", "2011-Q1", "2012-Q3"];

// Case 7.
test("without one of them, 10 rows and «de 10», without the years", async () => {
  answerWith((data) => {
    noneGoodIn(data, REAL);
    data.indicators.shift();
    for (const item of [data.today, ...data.before_crises, ...data.quarters]) {
      item.indicators.shift();
      item.counts.with_position = 10;
    }
  });
  await visit();
  expect(rows()).toHaveLength(10);
  expect(rows()[0]!.textContent).toBe("Producción industrial: hoy, bien");
  expect(stripOf(rows()[0]).map(gradeOf)).toEqual(
    quarters.map((quarter) => quarter.indicators[1]!.grade),
  );
  expect(summary()).not.toContain(YEARS_TEXT);
  expect(summary()).toContain("Hoy, 4 de 10 están");
});

// Case 8.
test.each([
  ["a fourth year", [...REAL, "2013-Q1"], false],
  ["one of the three without them", REAL.slice(0, 4), false],
  ["the three years and no other", REAL, true],
  ["none, as in the example", [], false],
])("the text of the years, with %s", async (_name, periods, isThere) => {
  answerWith((data) => {
    noneGoodIn(data, periods);
  });
  await visit();
  expect(summary()?.includes(YEARS_TEXT)).toBe(isThere);
});

test("a quarter with one of the 11 missing does not count", async () => {
  answerWith((data) => {
    noneGoodIn(data, REAL);
    const quarter = data.quarters.find(({ period }) => period === "2012-Q3");
    quarter!.counts.with_position = 10;
  });
  await visit();
  expect(summary()).not.toContain(YEARS_TEXT);
});

// Case 9.
const ROWS =
  "Cada fila es un indicador y cada franja, un trimestre desde 2000.";
const HALF = "en la mitad buena de su historia.";
test.each([
  [5, 11, "Hoy son 5 de 11.", `Hoy, 5 de 11 están ${HALF}`],
  [1, 11, "Hoy es 1 de 11.", `Hoy, 1 de 11 está ${HALF}`],
  [0, 11, "Hoy no hay ninguno.", `Hoy, ninguno de los 11 está ${HALF}`],
  [0, 0, "Sin dato.", "Sin dato."],
])("today %i of %i, after the years and alone", async (...item) => {
  const [good, total, afterYears, alone] = item;
  for (const periods of [REAL, []]) {
    answerWith((data) => {
      noneGoodIn(data, periods);
      Object.assign(data.today.counts, { good, with_position: total });
    });
    await visit();
    expect(summary()).toBe(
      periods.length > 0
        ? `${ROWS} ${YEARS_TEXT} ${afterYears}`
        : `${ROWS} ${alone}`,
    );
    expect(LONGEST_RADIOGRAPHY_SUMMARY.length).toBeGreaterThanOrEqual(
      summary()!.length,
    );
    cleanup();
  }
});

// Case 10.
test("without quarters, the rows say so and the rest goes on", async () => {
  answerWith((data) => {
    data.quarters = [];
  });
  await visit();
  expect(
    rows().map((row) => row.querySelector(".rows-scale")?.textContent),
  ).toEqual(indicators.map(() => "Sin dato"));
  expect(rows().map(todayOf).map(gradeOf)).toEqual(
    today.indicators.map(({ grade }) => grade),
  );
  expect(document.querySelector(".rows-crisis")).toBeNull();
  expect(screen.getByRole("region", { name: "Cómo se lee" })).toBeDefined();
});

// Case 11.
test.each([
  ["503", () => jsonResponse({}, 503)],
  ["no network", () => Promise.reject(new TypeError("Failed to fetch"))],
])("with %s, it says so and it can be retried", async (_name, answer) => {
  answers.situation = answer;
  vi.useFakeTimers();
  open("/radiografia");
  render(<App />);
  // Without network it insists until the limit: the server could be waking up.
  await act(() => vi.advanceTimersByTimeAsync(TIME_LIMIT_MS));
  vi.useRealTimers();
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Datos no disponibles",
  );
  expect(document.querySelector(".radiography-body")).toBeNull();
  delete answers.situation;
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await screen.findByRole("list", { name: "Indicadores" });
  expect(rows()).toHaveLength(11);
});

// What only this page uses is checked apart.
test("a wrong grade leaves «Dónde estamos» as it was", async () => {
  answerWith((data) => {
    data.quarters[3]!.indicators[0]!.grade = 7;
  });
  open("/radiografia");
  render(<App />);
  await screen.findByRole("alert");
  expect(screen.queryByRole("list", { name: "Indicadores" })).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: "Dónde estamos" }));
  await screen.findByRole("group", { name: "Momento" });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    today.headline,
  );
});

// Case 12. That nothing moves is measured in Chrome at every width.
test("while it loads, the place of the text and of the rows is kept", () => {
  answers.situation = () => new Promise(() => undefined);
  open("/radiografia");
  render(<App />);
  const place = document.querySelector<HTMLElement>(".situation-summary");
  expect(place?.textContent).toContain("Cargando");
  expect(JSON.parse(place!.style.getPropertyValue("--longest"))).toBe(
    LONGEST_RADIOGRAPHY_SUMMARY,
  );
  expect(document.querySelector(".radiography-body")?.textContent).toBe("");
});

// Case 14.
test("each indicator is heard once and leads to its page", async () => {
  await visit();
  expect(rows().map((row) => row.textContent)).toEqual(
    today.indicators.map(
      ({ grade_text: text }, index) =>
        `${indicators[index]!.name}: hoy, ${text!.toLowerCase()}`,
    ),
  );
  for (const { id, name } of indicators) {
    const link = screen.getByRole("link", { name });
    const page = INDICATOR_PAGES.find((item) => item.id === id)!;
    expect(link.getAttribute("href")).toBe(pagePath(page));
    expect(link.tabIndex).toBe(0);
  }
  for (const drawing of document.querySelectorAll(
    ".grade-strip, .rows-crises, .rows-years",
  )) {
    expect(drawing.closest("[aria-hidden=true]")).not.toBeNull();
    expect(drawing.querySelector("a")).toBeNull();
  }
});

test("neither the position nor the figure of any indicator is shown", async () => {
  await visit();
  expect(document.querySelector(".radiography-body")?.textContent).not.toMatch(
    /\d,\d/,
  );
});

test("at the end, how to read it and the date of each figure of today", async () => {
  await visit();
  const guide = screen.getByRole("region", { name: "Cómo se lee" });
  const paragraphs = [...guide.querySelectorAll(":scope > p")].map(
    (item) => item.textContent,
  );
  expect(paragraphs).toHaveLength(4);
  expect(paragraphs[0]).toMatch(/^Bien o mal: comparamos/);
  expect(paragraphs[1]).toMatch(/^No salen cuatro: deuda de los hogares, /);
  expect(paragraphs.slice(2)).toEqual([
    "Hoy es el último dato de cada indicador, que puede ser posterior al último trimestre de la fila.",
    "Datos de Eurostat y del Banco de España. Los grados los calculamos nosotros.",
  ]);
  expect(guide.querySelector("details")?.open).toBe(false);
  const dates = [...guide.querySelectorAll("dl > div")];
  expect(dates).toHaveLength(11);
  expect(dates[0]?.textContent).toBe("PIB4.º trimestre de 2026");
  expect(dates[1]?.textContent).toBe("Producción industrialNoviembre de 2026");
  expect(within(guide).queryByRole("link")).toBeNull();
});
