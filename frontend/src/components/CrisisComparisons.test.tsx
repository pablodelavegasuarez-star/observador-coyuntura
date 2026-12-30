import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import type { Indicator } from "../api/indicator";
import {
  monthlyExample,
  noDataExample,
  quarterlyExample,
} from "../test/examples";
import { addSiteStyles } from "../test/siteStyles";
import CrisisComparisons from "./CrisisComparisons";

interface Case {
  readonly today: number | null;
  readonly then: number | null;
  readonly difference: number | null;
  readonly minimum?: number | null;
  readonly maximum?: number | null;
}

/** An indicator whose three crises have the same values. */
function withCase(
  { today, then, difference, minimum = 10, maximum = 30 }: Case,
  base: Indicator = monthlyExample,
): Indicator {
  return {
    ...base,
    history_minimum: minimum,
    history_maximum: maximum,
    latest: { ...base.latest, value: today },
    comparisons: base.comparisons.map((item) => ({
      ...item,
      point: { ...item.point, reference: then, current: today, difference },
    })),
  } as Indicator;
}

/** The first row: its drawing, its visible difference and its sentence. */
function firstRow(data: Indicator) {
  const { container } = render(
    <CrisisComparisons data={data} moments={undefined} />,
  );
  const row = container.querySelector("li")!;
  const style = (name: string): CSSStyleDeclaration | undefined =>
    row.querySelector<HTMLElement>(name)?.style;
  return {
    today: style(".distance-today")?.left,
    then: style(".distance-then")?.left,
    gap: [style(".distance-gap")?.left, style(".distance-gap")?.width],
    direction: row.querySelector(".distance-gap")?.classList[1],
    labels: [...row.querySelectorAll<HTMLElement>(".distance-label")].map(
      ({ textContent, style: { left, transform } }) => [
        textContent,
        left,
        transform,
      ],
    ),
    difference: row.querySelector(".crisis-difference")?.textContent,
    sentence: row.querySelector(".visually-hidden")?.textContent,
  };
}

const MARK = "* (calculado por nosotros)";

test("today below: the bar goes from today, on the left, to then", () => {
  const row = firstRow(withCase({ today: 15, then: 20, difference: -5 }));
  expect(row).toMatchObject({
    today: "25%",
    then: "50%",
    gap: ["25%", "25%"],
    direction: "from-today",
    difference: `−5,0 puntos${MARK}frente a justo antes de la crisis`,
  });
});

test("today above: the orange end is on the right", () => {
  const row = firstRow(withCase({ today: 25, then: 20, difference: 5 }));
  expect(row).toMatchObject({
    today: "75%",
    gap: ["50%", "25%"],
    direction: "from-then",
    difference: `+5,0 puntos${MARK}frente a justo antes de la crisis`,
  });
});

test("negative values", () => {
  const row = firstRow(
    withCase({
      today: -5,
      then: -15,
      difference: 10,
      minimum: -20,
      maximum: 0,
    }),
  );
  expect(row).toMatchObject({ today: "75%", then: "25%", gap: ["25%", "50%"] });
  expect(row.labels.map(([text]) => text)).toEqual([
    "Hoy −5,0 %",
    "Entonces −15,0 %",
  ]);
});

test("the same today as then", () => {
  const row = firstRow(withCase({ today: 20, then: 20, difference: 0 }));
  expect(row.sentence).toContain(
    `Entonces, 20,0 %. Igual${MARK} que justo antes de la crisis.`,
  );
  expect(row).toMatchObject({
    today: "50%",
    then: "50%",
    gap: ["50%", "0%"],
    difference: `Igual${MARK}que justo antes de la crisis`,
  });
});

// Moved back by the same share of its width, the text ends where the line does.
test.each([
  ["minimum", 10, "0%", "translateX(0%)"],
  ["maximum", 30, "100%", "translateX(-100%)"],
])("at the %s the text stays inside", (_name, today, left, transform) => {
  const row = firstRow(withCase({ today, then: 20, difference: 1 }));
  expect(row.today).toBe(left);
  expect(row.labels[0]?.slice(1)).toEqual([left, transform]);
});

test("almost equal values keep each one its text, over and under the line", () => {
  const row = firstRow(withCase({ today: 20, then: 20.1, difference: -0.1 }));
  expect(row.today).toBe("50%");
  expect(parseFloat(row.then ?? "")).toBeCloseTo(50.5);
  expect(row.labels.map(([text]) => text)).toEqual([
    "Hoy 20,0 %",
    "Entonces 20,1 %",
  ]);
});

test("long figures, and quarters with their short name", () => {
  const data = withCase(
    {
      today: 359_294,
      then: 297_654,
      difference: 20.7,
      minimum: 228_493,
      maximum: 359_294,
    },
    quarterlyExample,
  );
  const row = firstRow(data);
  expect(row.labels[0]).toEqual(["Hoy 359.294", "100%", "translateX(-100%)"]);
  expect(document.body.textContent).toContain(
    "Crisis de 2008 2.º trimestre de 2008",
  );
  expect(row.sentence).toBe(
    `Crisis de 2008, segundo trimestre de 2008. Hoy, 359.294. Entonces, 297.654. 20,7 % más${MARK} que justo antes de la crisis.`,
  );
});

test("without today's value there is no mark of today and no bar", () => {
  const row = firstRow(noDataExample);
  expect(row).toMatchObject({
    today: undefined,
    gap: [undefined, undefined],
    difference: "Sin dato",
    sentence:
      "Crisis de 2008, junio de 2008. Hoy, sin dato. Entonces, 22,2 %. Diferencia: sin dato.",
  });
  expect(row.then).toBeDefined();
  expect(row.labels[0]?.[0]).toBe("Hoy sin dato");
});

test("without the value of then, today is still drawn", () => {
  const row = firstRow(withCase({ today: 20, then: null, difference: null }));
  expect(row).toMatchObject({
    today: "50%",
    then: undefined,
    difference: "Sin dato",
  });
  expect(row.labels[1]?.[0]).toBe("Entonces sin dato");
});

test("without any history, nothing is drawn and nothing breaks", () => {
  const row = firstRow(
    withCase({
      today: null,
      then: null,
      difference: null,
      minimum: null,
      maximum: null,
    }),
  );
  expect(row).toMatchObject({ today: undefined, then: undefined });
  expect(document.body.textContent).toContain(
    "del mínimo desde 2000 (sin dato) al máximo (sin dato)",
  );
  expect(document.body.innerHTML).not.toMatch(/NaN|null|undefined/);
});

test("the three rows have the same scale", () => {
  const { container } = render(
    <CrisisComparisons
      moments={undefined}
      data={{
        ...monthlyExample,
        history_minimum: 10,
        history_maximum: 30,
        comparisons: monthlyExample.comparisons.map((item, index) => ({
          ...item,
          point: {
            ...item.point,
            current: 15,
            reference: [10, 20, 30][index] ?? null,
          },
        })),
      }}
    />,
  );
  const places = (name: string): string[] =>
    [...container.querySelectorAll<HTMLElement>(name)].map(
      ({ style }) => style.left,
    );
  expect(places(".distance-today")).toEqual(["25%", "25%", "25%"]);
  expect(places(".distance-then")).toEqual(["0%", "50%", "100%"]);
});

test("warns that the reference of 2012 was already affected by 2008", () => {
  const { container } = render(
    <CrisisComparisons data={monthlyExample} moments={undefined} />,
  );
  expect(container.querySelector(".note")?.textContent).toContain(
    "La referencia de la crisis de 2012 ya estaba afectada por la crisis de 2008.",
  );
});

test("explains the bar with the colours of its two marks", () => {
  const { container } = render(
    <CrisisComparisons data={monthlyExample} moments={undefined} />,
  );
  expect(container.querySelector(".crisis-key")?.textContent).toBe(
    "La barra es la distancia entre el dato de hoy (marca naranja) y el de justo antes de cada crisis (marca azul). Más a la derecha, un dato más alto.",
  );
});

test("the two marks are equal lines, without anything round to drag", () => {
  const removeStyles = addSiteStyles();
  const { container } = render(
    <CrisisComparisons data={monthlyExample} moments={undefined} />,
  );
  const [today, then] = [".distance-today", ".distance-then"].map((name) =>
    getComputedStyle(container.querySelector(name)!),
  );
  for (const mark of [today, then]) {
    expect(mark?.width).toBe("4px");
    expect(mark?.height).toBe("32px");
    expect(parseFloat(mark?.borderRadius ?? "")).toBe(0);
  }
  // One a little over the other: with the same value, both can be seen.
  expect(today?.top).not.toBe(then?.top);
  removeStyles();
});

test("a screen reader hears one sentence for each row, and not the drawing", () => {
  const { container } = render(
    <CrisisComparisons data={monthlyExample} moments={undefined} />,
  );
  for (const row of container.querySelectorAll("li")) {
    const [sentence, drawing, ...rest] = row.children;
    expect(sentence?.closest("[aria-hidden]")).toBeNull();
    expect(drawing?.getAttribute("aria-hidden")).toBe("true");
    expect(rest).toEqual([]);
  }
  expect(container.querySelector("li p")?.textContent).toBe(
    `Crisis de 2008, junio de 2008. Hoy, 21,2 %. Entonces, 22,2 %. 1,0 puntos menos${MARK} que justo antes de la crisis.`,
  );
});
