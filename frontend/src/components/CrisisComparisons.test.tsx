import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { Indicator } from "../api/indicator";
import { monthlyExample, quarterlyExample } from "../test/examples";
import CrisisComparisons from "./CrisisComparisons";

/** Place of today's mark when the history goes from 10 to 30. */
function placeOfToday(value: number, minimum = 10, maximum = 30): string {
  const { container } = render(
    <CrisisComparisons
      data={{
        ...monthlyExample,
        history_minimum: minimum,
        history_maximum: maximum,
        latest: { ...monthlyExample.latest, value },
      }}
    />,
  );
  return container.querySelector<HTMLElement>(".today")?.style.left ?? "";
}

test.each([
  ["the minimum, on the left", 10, "0%"],
  ["a quarter of the way", 15, "25%"],
  ["the middle", 20, "50%"],
  ["the maximum, on the right", 30, "100%"],
])("places a value at %s", (_name, value, place) => {
  expect(placeOfToday(value)).toBe(place);
});

test("places negative values too", () => {
  expect(placeOfToday(-15, -20, 0)).toBe("25%");
});

test("places each value before a crisis in its own line", () => {
  const { container } = render(
    <CrisisComparisons
      data={{
        ...monthlyExample,
        history_minimum: 10,
        history_maximum: 30,
        comparisons: monthlyExample.comparisons.map((item, index) => ({
          ...item,
          point: { ...item.point, reference: [10, 15, 30][index] ?? null },
        })),
      }}
    />,
  );
  const marks = container.querySelectorAll<HTMLElement>(".mark:not(.today)");
  expect([...marks].map(({ style }) => style.left)).toEqual([
    "0%",
    "25%",
    "100%",
  ]);
});

/** Text of the item of a crisis, as a screen reader finds it. */
function crisisText(data: Indicator, label: string): string | undefined {
  render(<CrisisComparisons data={data} />);
  return screen
    .getAllByRole("listitem")
    .map(({ textContent }) => textContent)
    .find((text) => text.startsWith(`Antes de ${label}:`));
}

const MARK = "* (calculado por nosotros)";

test("keeps the value before a crisis and its comparison together", () => {
  expect(crisisText(monthlyExample, "2008")).toBe(
    `Antes de 2008: 22,2 %Hoy, 1,0 puntos menos${MARK}Con la media de 12 meses: 1,0 puntos menos${MARK}`,
  );
});

test("a quarterly indicator compares with the average of 4 quarters", () => {
  expect(crisisText(quarterlyExample, "2020")).toBe(
    `Antes de 2020: 126.347Hoy, 14,7 % más${MARK}Con la media de 4 trimestres: 16,6 % más${MARK}`,
  );
});

test.each([
  ["equal", 0, `Hoy, igual${MARK}`],
  ["unknown", null, "Hoy: sin dato"],
])("says it when the difference is %s", (_name, difference, expected) => {
  const comparisons = monthlyExample.comparisons.map((item) => ({
    ...item,
    point: { ...item.point, difference },
  }));
  expect(crisisText({ ...monthlyExample, comparisons }, "2008")).toContain(
    `${expected}Con la media`,
  );
});

test("keeps the comparisons if there is no minimum or maximum", () => {
  const data = {
    ...monthlyExample,
    history_minimum: null,
    history_maximum: null,
  };
  expect(crisisText(data, "2020")).toContain("Hoy, 1,0 puntos más");
  expect(document.querySelector(".mark")).toBeNull();
  expect(document.body.textContent).toContain("Mínimo: sin dato");
});
