import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { monthlyExample } from "../test/examples";
import HistoryBar from "./HistoryBar";

/** Place of today's mark when the history goes from 10 to 30. */
function placeOfToday(value: number, minimum = 10, maximum = 30): string {
  const { container } = render(
    <HistoryBar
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
    <HistoryBar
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
