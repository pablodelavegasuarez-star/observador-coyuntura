import { expect, test } from "vitest";
import {
  AXIS_START,
  firstMonthOf,
  lastMonthOf,
  yearOf,
  yearTicks,
} from "./timeAxis";

test("a quarter goes in its last month, and its band starts in the first", () => {
  expect(lastMonthOf("2008-Q3")).toBe(lastMonthOf("2008-09"));
  expect(firstMonthOf("2008-Q3")).toBe(firstMonthOf("2008-07"));
  expect(lastMonthOf("2009-Q4")).toBe(lastMonthOf("2009-12"));
  expect(firstMonthOf("2008-07")).toBe(lastMonthOf("2008-07"));
});

test("the months follow one another, also from year to year", () => {
  expect(lastMonthOf("2001-01") - lastMonthOf("2000-12")).toBe(1);
  expect(lastMonthOf("2000-01")).toBe(AXIS_START);
});

test("marks the start of one year out of five, up to the end", () => {
  expect(yearTicks(lastMonthOf("2026-10")).map(yearOf)).toEqual([
    "2000",
    "2005",
    "2010",
    "2015",
    "2020",
    "2025",
  ]);
  expect(yearTicks(lastMonthOf("2029-12"))).toHaveLength(6);
  expect(yearTicks(lastMonthOf("2030-01"))).toHaveLength(7);
});
