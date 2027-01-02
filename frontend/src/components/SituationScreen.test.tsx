// The cases of section 10 of docs/diseno/especificacion-pantallas.md.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import type { SituationResponse } from "../api/schema";
import { INDICATOR_PAGES, pagePath } from "../pages";
import { jsonResponse, pretendApi } from "../test/api";
import { situationExample } from "../test/examples";
import { addSiteStyles } from "../test/siteStyles";
import { LONGEST_HEADLINE, LONGEST_SUMMARY } from "./SituationScreen";

const { answers, asked, open } = pretendApi();

// jsdom draws nothing: a map of 1088 px and letters of 7 px.
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly #notify: () => void;
      constructor(notify: () => void) {
        this.#notify = notify;
      }
      observe(): void {
        this.#notify();
      }
      disconnect(): void {
        // Nothing to stop.
      }
    },
  );
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1088);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return (this.textContent ?? "").length * 7;
    },
  );
});

function onPhone(): void {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/** Changes the example before the page asks for it. */
function answerWith(change: (data: SituationResponse) => void): void {
  const data = structuredClone(situationExample) as SituationResponse;
  change(data);
  answers.situation = () => jsonResponse(data);
}

async function visit(address = "/donde-estamos"): Promise<void> {
  open(address);
  render(<App />);
  await screen.findByRole("group", { name: "Momento" });
  await vi.waitFor(() => {
    expect(document.querySelector(".is-waiting")).toBeNull();
  });
}

const title = (): string | null =>
  screen.getByRole("heading", { level: 1 }).textContent;
const pressed = (): (string | null)[] =>
  within(screen.getByRole("group", { name: "Momento" }))
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-pressed") === "true")
    .map((button) => button.textContent);
const inMap = (): (string | null)[] =>
  within(screen.getByRole("list", { name: "Indicadores" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);
const text = (selector: string): string | null | undefined =>
  document.querySelector(selector)?.textContent;

const { today, before_crises: crises, indicators } = situationExample;
const TRENDS = { better: "a mejor", same: "casi igual", worse: "a peor" };
/** What a screen reader hears of each one, in the order of the API. */
const heard = (moment: {
  readonly indicators: (typeof today)["indicators"];
}): string[] =>
  moment.indicators.map(
    ({ is_good, trend }, index) =>
      `${indicators[index]!.name}: ${is_good ? "bien" : "mal"}, ${TRENDS[trend!]}`,
  );

// Case 1.
test("shows today with the texts and the counts of the API", async () => {
  await visit();
  expect(title()).toBe(today.headline);
  expect(text(".situation-summary")).toBe(today.summary);
  expect(pressed()).toEqual(["Hoy"]);
  expect(inMap()).toEqual(heard(today));
  expect(text(".counts-ends")).toBe("Hoy, 6 empeoran, 5 mejoran");
  expect(document.title).toBe("Dónde estamos · Observador de coyuntura");
  expect(asked).toEqual(["situation"]);
});

test("the counts are shown as they come, without counting again", async () => {
  onPhone();
  answerWith((data) => {
    data.today.counts.better = 9;
  });
  await visit();
  expect(
    screen.getByRole("heading", { name: "Han ido a mejor (9)" }),
  ).toBeDefined();
  expect(text(".counts-ends")).toContain("9 mejoran");
});

// Case 2.
test("the address says the moment, and an unknown one is today", async () => {
  await visit("/donde-estamos?momento=2008");
  expect(pressed()).toEqual(["Justo antes de 2008"]);
  expect(title()).toBe(crises[0]!.headline);
  expect(inMap()).toEqual(heard(crises[0]!));
});

test("an unknown moment shows today", async () => {
  await visit("/donde-estamos?momento=1999");
  expect(pressed()).toEqual(["Hoy"]);
  expect(title()).toBe(today.headline);
});

test("choosing a moment changes the address and keeps focus and place", async () => {
  await visit();
  const chart = document.querySelector(".counts")?.innerHTML;
  const button = screen.getByRole("button", { name: "Justo antes de 2020" });
  button.focus();
  fireEvent.click(button);
  expect(window.location.search).toBe("?momento=2020");
  expect(title()).toBe(crises[2]!.headline);
  expect(inMap()).toEqual(heard(crises[2]!));
  expect(document.activeElement).toBe(button);
  expect(window.scrollTo).not.toHaveBeenCalled();
  // The chart of the counts does not depend on the moment.
  expect(document.querySelector(".counts")?.innerHTML).toBe(chart);
  expect(screen.getByRole("status").textContent).toContain(crises[2]!.headline);
  fireEvent.click(screen.getByRole("button", { name: "Hoy" }));
  expect(window.location.search).toBe("");
  expect(asked).toEqual(["situation"]);
});

// Cases 3 and 4: what is seen is rounded; the API decided before rounding.
const ROUNDED = [
  [true, "same", "bien, casi igual", "good"],
  [false, "better", "mal, a mejor", "bad"],
] as const;

test.each(ROUNDED)(
  "position 50.0 and change 5.0, good %s and %s: «%s»",
  async (isGood, trend, words, tone) => {
    answerWith((data) => {
      Object.assign(data.today.indicators[0]!, {
        position: 50,
        position_year_before: 45,
        position_change: 5,
        is_good: isGood,
        trend,
      });
    });
    await visit();
    expect(inMap()[0]).toBe(`PIB: ${words}`);
    expect(document.querySelector(".map-dot")?.classList).toContain(tone);
    expect(document.querySelector(".map-box li")?.classList).toContain(tone);
  },
);

// Cases 5 and 6, in the map and in the list.
test.each([true, false])(
  "without position or trend, it is said below: map %s",
  async (hasMap) => {
    if (!hasMap) {
      onPhone();
    }
    answerWith((data) => {
      const [gdp, production] = data.today.indicators;
      const noTrend = {
        position_year_before: null,
        position_change: null,
        trend: null,
      };
      Object.assign(gdp!, noTrend, {
        value: null,
        position: null,
        is_good: null,
      });
      Object.assign(production!, noTrend);
    });
    await visit();
    const missing = [...document.querySelectorAll(".missing-names li")];
    expect(missing.map((item) => item.textContent)).toEqual([
      "Sin dato: PIB",
      "Sin comparación con hace un año: Producción industrial, bien",
    ]);
    expect(
      document.querySelectorAll(".map-box li, .situation-list li"),
    ).toHaveLength(9);
  },
);

// Case 7.
test("without one of them, the others are there and the text says 10", async () => {
  answerWith((data) => {
    data.indicators.shift();
    for (const moment of [data.today, ...data.before_crises]) {
      moment.indicators.shift();
    }
    // Even if the counts of 2007 were the ones of the fixed text.
    const quarter = data.quarters.find(({ period }) => period === "2007-Q4");
    Object.assign(quarter!.counts, { better: 0, worse: 10 });
  });
  await visit();
  expect(inMap()).toHaveLength(10);
  expect(text(".counts-text")).toBe(
    "De los 10, con la misma regla que el mapa.",
  );
});

test("the text about 2007 is there only while the data say so", async () => {
  await visit();
  expect(text(".counts-text")).toBe(
    "De los 11, con la misma regla que el mapa.",
  );
});

test("the text about 2007 is there when the data say so", async () => {
  onPhone();
  answerWith((data) => {
    const quarter = data.quarters.find(({ period }) => period === "2007-Q4");
    Object.assign(quarter!.counts, { better: 0, worse: 10 });
  });
  await visit();
  expect(text(".counts-text")).toBe(
    "De los 11, con la misma regla que arriba. A finales de 2007 no mejoraba ninguno y 10 empeoraban; la crisis empezó tres trimestres después. Antes de la de 2020 no hubo una señal clara.",
  );
});

// Cases 8 and 9. That the names do not touch is in placeNames.test.ts.
test("the list has three groups, from the best to the worst position", async () => {
  onPhone();
  await visit();
  expect(
    screen
      .getAllByRole("heading", { level: 3 })
      .map((item) => item.textContent),
  ).toEqual([
    "Han ido a mejor (5)",
    "Casi igual que hace un año (0)",
    "Han ido a peor (6)",
  ]);
  const group = (name: RegExp): string | null =>
    screen.getByRole("region", { name }).textContent;
  expect(group(/Casi igual/)).toBe("Casi igual que hace un año (0)Ninguno");
  const better = within(
    screen.getByRole("region", { name: /a mejor/ }),
  ).getAllByRole("listitem");
  expect(better.map((item) => item.textContent)).toEqual([
    "Consumo de los hogares: bien, a mejor",
    "Producción industrial: bien, a mejor",
    "Créditos dudosos: bien, a mejor",
    "Uso de la capacidad productiva: mal, a mejor",
    "Tasa de paro: mal, a mejor",
  ]);
  const bar = better[0]!.querySelector(".position-bar")!;
  expect(bar.getAttribute("aria-hidden")).toBe("true");
  expect(bar.querySelector<HTMLElement>(".position-dot")?.style.left).toBe(
    "99.1%",
  );
  expect(bar.querySelector<HTMLElement>(".position-line")?.style.left).toBe(
    "70.1%",
  );
});

// Case 10. That they are apart is measured in Chrome: jsdom has no heights.
test.each([
  [3, 3, "3 empeoran", "3 mejoran"],
  [1, 1, "1 empeora", "1 mejora"],
  [0, 0, "ninguno empeora", "ninguno mejora"],
])("%i and %i have their two texts", async (worse, better, one, other) => {
  answerWith((data) => {
    Object.assign(data.today.counts, { worse, better });
  });
  await visit();
  expect(text(".counts-ends")).toBe(`Hoy, ${one}, ${other}`);
  const ends = [...document.querySelectorAll(".counts-ends > [style]")];
  expect(ends.map((item) => item.className)).toEqual([
    "bad is-above",
    "good is-below",
  ]);
});

test("the chart starts in 2001, when there is a year before", async () => {
  await visit();
  const points = document
    .querySelector(".counts-plot path")
    ?.getAttribute("d")
    ?.match(/[ML]/g);
  // 107 quarters, without the four of 2000 and with today.
  expect(points).toHaveLength(104);
  expect(
    [...document.querySelectorAll(".counts-crisis")].map(
      (item) => item.textContent,
    ),
  ).toEqual(["2008", "2012", "2020"]);
});

// Case 11.
test("without quarters, the chart says so and the rest goes on", async () => {
  answerWith((data) => {
    data.quarters = [];
  });
  await visit();
  expect(text(".counts-chart")).toBe("Sin dato");
  expect(inMap()).toHaveLength(11);
});

// Case 12.
test("if the API fails, it says so and it can be retried", async () => {
  answers.situation = () => jsonResponse({}, 503);
  open("/donde-estamos");
  render(<App />);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Datos no disponibles",
  );
  expect(title()).toBe("Dónde estamos");
  delete answers.situation;
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await screen.findByRole("group", { name: "Momento" });
  expect(title()).toBe(today.headline);
});

// Case 13. That nothing moves is measured in Chrome at every width.
test("while it loads, the place of the texts and of the data is kept", () => {
  answers.situation = () => new Promise(() => undefined);
  open("/donde-estamos");
  render(<App />);
  expect(title()).toBe("Dónde estamos");
  expect(text(".situation-summary")).toContain("Cargando");
  expect(document.querySelector(".situation-moment")).not.toBeNull();
  expect(document.querySelector(".counts-chart")).not.toBeNull();
});

test("the texts that keep the place are as long as any of the API", () => {
  for (const { headline, summary } of [today, ...crises]) {
    expect(LONGEST_HEADLINE.length).toBeGreaterThanOrEqual(headline!.length);
    expect(LONGEST_SUMMARY.length).toBeGreaterThanOrEqual(summary!.length);
  }
});

test("without a headline, the title is the name of the page", async () => {
  answerWith((data) => {
    data.today.headline = null;
  });
  await visit();
  expect(title()).toBe("Dónde estamos");
});

// Case 14.
test.each([true, false])(
  "each indicator is heard once and leads to its page: map %s",
  async (hasMap) => {
    if (!hasMap) {
      onPhone();
    }
    await visit();
    for (const { id, name } of indicators) {
      const link = screen.getByRole("link", { name });
      const page = INDICATOR_PAGES.find((item) => item.id === id)!;
      expect(link.getAttribute("href")).toBe(pagePath(page));
      expect(link.closest("[aria-hidden]")).toBeNull();
    }
    for (const hidden of document.querySelectorAll("[aria-hidden]")) {
      expect(hidden.querySelector("a, button")).toBeNull();
    }
  },
);

test("at the end, how to read it and the date of each figure", async () => {
  await visit("/donde-estamos?momento=2008");
  const guide = screen.getByRole("region", { name: "Cómo se lee" });
  expect(guide.textContent).toContain(
    "No salen cuatro: deuda de los hogares, financiación a los hogares, tasa de ahorro y compraventa de viviendas.",
  );
  expect(situationExample.not_judged).toHaveLength(4);
  expect(guide.querySelector("details")?.open).toBe(false);
  const dates = [...guide.querySelectorAll("dl > div")];
  expect(dates).toHaveLength(11);
  expect(dates[0]?.textContent).toBe("PIB2.º trimestre de 2008");
  expect(dates[1]?.textContent).toBe("Producción industrialJunio de 2008");
});

// Rules P4 and P7.
test("the map has neither orange nor the figure of any indicator", async () => {
  const removeStyles = addSiteStyles();
  try {
    await visit();
    const map = document.querySelector(".map")!;
    expect(map.querySelector(".today-dot")).toBeNull();
    expect(map.textContent).not.toMatch(/\d,\d/);
  } finally {
    removeStyles();
  }
});
