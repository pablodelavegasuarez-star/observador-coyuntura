import { describe, expect, test } from "vitest";
import {
  averageMoments,
  monthlyMoments,
  noDataMoments,
  quarterlyMoments,
} from "../test/examples";
import { isMoments, nearestMoment, yearBefore } from "./moments";

const EMPTY = { ...monthlyMoments, moments: [], highest: null, lowest: null };

// The backend tests check that the API sends exactly these examples.
test("accepts the examples of the contract, and an empty list", () => {
  for (const example of [
    monthlyMoments,
    quarterlyMoments,
    averageMoments,
    noDataMoments,
    EMPTY,
  ]) {
    expect(isMoments(example)).toBe(true);
  }
});

test("accepts today as the record, and unknown fields", () => {
  const today = { period: "2026-10", is_current: true, new_field: 1 };
  expect(isMoments({ ...monthlyMoments, highest: today, new_field: 1 })).toBe(
    true,
  );
});

describe.each([monthlyMoments, quarterlyMoments])(
  "an answer with frequency $frequency",
  (example) => {
    test.each(Object.keys(example))("is rejected without %s", (field) => {
      const incomplete: Record<string, unknown> = { ...example };
      delete incomplete[field];
      expect(isMoments(incomplete)).toBe(false);
    });
  },
);

const [first, second, ...rest] = monthlyMoments.moments;
test.each<[string, unknown]>([
  ["what is not an object", null],
  ["another frequency", { ...monthlyMoments, frequency: "Q" }],
  ["another measure", { ...monthlyMoments, basis: "median" }],
  ["another unit", { ...monthlyMoments, difference_unit: "euros" }],
  ["a jump in the list", { ...monthlyMoments, moments: [first, ...rest] }],
  [
    "a list in another order",
    { ...monthlyMoments, moments: [second, first, ...rest] },
  ],
  [
    "a list that does not reach today",
    { ...monthlyMoments, moments: monthlyMoments.moments.slice(0, -1) },
  ],
  [
    "a value that would have to be rounded",
    {
      ...monthlyMoments,
      moments: [{ ...first, value: 26.55 }, second, ...rest],
    },
  ],
  [
    "a difference that would have to be rounded",
    {
      ...monthlyMoments,
      moments: [{ ...first, difference: 0.25 }, second, ...rest],
    },
  ],
  [
    "a difference without its value",
    {
      ...monthlyMoments,
      moments: [{ ...first, value: null }, second, ...rest],
    },
  ],
  [
    "a difference without the value of today",
    { ...monthlyMoments, current: { ...monthlyMoments.current, value: null } },
  ],
  [
    "a record out of the list",
    { ...monthlyMoments, highest: { period: "1999-12", is_current: false } },
  ],
  [
    "a record of today with another period",
    { ...monthlyMoments, lowest: { period: "2020-01", is_current: true } },
  ],
])("rejects %s", (_name, data) => {
  expect(isMoments(data)).toBe(false);
});

test("the nearest period, at both ends of the list", () => {
  expect(nearestMoment(averageMoments, "2013-02")?.period).toBe("2013-02");
  expect(nearestMoment(averageMoments, "2007-03")?.period).toBe("2007-12");
  expect(nearestMoment(averageMoments, "2026-12")?.period).toBe("2026-09");
  expect(nearestMoment(quarterlyMoments, "2026-Q4")?.period).toBe("2026-Q2");
  expect(nearestMoment(EMPTY, "2013-02")).toBeUndefined();
});

test("a year before, in months and in quarters", () => {
  expect(yearBefore("2026-10")).toBe("2025-10");
  expect(yearBefore("2026-Q3")).toBe("2025-Q3");
});
