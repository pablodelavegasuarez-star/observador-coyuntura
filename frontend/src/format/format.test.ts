import { expect, test } from "vitest";
import {
  describeFlag,
  formatChange,
  formatDay,
  formatMonth,
  formatNumber,
} from "./format";

test.each([
  [21.2, "21,2"],
  [10, "10,0"],
  [0, "0,0"],
])("formats the number %d as %s", (value, text) => {
  expect(formatNumber(value)).toBe(text);
});

test.each([
  [0.3, "+0,3"],
  [-3.6, "−3,6"],
  [0, "0,0"],
])("formats the change %d as %s", (value, text) => {
  expect(formatChange(value)).toBe(text);
});

test("writes months and days without any time zone", () => {
  expect(formatMonth("2000-01")).toBe("enero de 2000");
  expect(formatMonth("2026-12")).toBe("diciembre de 2026");
  expect(formatDay("2026-12-02")).toBe("2 de diciembre de 2026");
});

test("explains known flags and shows unknown ones untranslated", () => {
  expect(describeFlag("p")).toBe("Provisional");
  expect(describeFlag("bp")).toBe("bp");
});
