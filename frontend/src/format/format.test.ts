import { expect, test } from "vitest";
import {
  capitalise,
  describeFlag,
  formatDay,
  formatChange,
  formatDifference,
  formatLevel,
  formatNumber,
  formatPeriod,
  formatRange,
  formatShortPeriod,
  formatSigned,
  formatTerm,
  formatUnit,
  isProvisional,
  splitUnit,
} from "./format";

test("writes numbers in Spanish with the decimals of the indicator", () => {
  expect(formatNumber(10, 1)).toBe("10,0");
  expect(formatNumber(-1.5, 1)).toBe("−1,5");
  expect(formatNumber(3.9, 2)).toBe("3,90");
  expect(formatNumber(359294, 0)).toBe("359.294");
});

test("writes the sign of a change, and none for zero", () => {
  expect(formatSigned(0.3, 1)).toBe("+0,3");
  expect(formatSigned(-0.3, 1)).toBe("−0,3");
  expect(formatSigned(0, 1)).toBe("0,0");
});

test("says «puntos» for percentage points", () => {
  expect(formatUnit("p. p.")).toBe("puntos");
  expect(formatUnit("puntos")).toBe("puntos");
  expect(formatUnit("%")).toBe("%");
});

test("keeps the «%» next to the figure", () => {
  expect(splitUnit("% del PIB")).toEqual({ symbol: "%", rest: "del PIB" });
  expect(splitUnit("% (tasa interanual)").rest).toBe("tasa interanual");
  expect(splitUnit("%")).toEqual({ symbol: "%", rest: "" });
  expect(splitUnit("Número de viviendas").symbol).toBe("");
  expect(formatLevel(10.3, { unit: "% del PIB", level_decimals: 1 })).toBe(
    "10,3 %",
  );
  expect(formatLevel(8569, { unit: "Viviendas", level_decimals: 0 })).toBe(
    "8569",
  );
  expect(formatLevel(null, { unit: "%", level_decimals: 1 })).toBe("sin dato");
});

test("writes a change with its sign, and «Igual» instead of 0,0", () => {
  expect(formatChange(0.5, "p. p.", 1)).toBe("+0,5 puntos");
  expect(formatChange(-20.7, "%", 1)).toBe("−20,7 %");
  expect(formatChange(0, "%", 1)).toBe("Igual");
  expect(formatTerm(-0.5, "un mes")).toBe("en un mes");
  expect(formatTerm(null, "un mes")).toBe("en un mes");
  expect(formatTerm(0, "un mes")).toBe("que hace un mes");
});

test("says a difference with words, to be read aloud", () => {
  const points = {
    reference: 1,
    current: 1,
    difference: 0,
    unit: "p. p.",
  } as const;
  expect(formatDifference(points, -0.5, 1)).toBe("0,5 puntos menos");
  expect(formatDifference({ ...points, unit: "%" }, 20.7, 1)).toBe(
    "20,7 % más",
  );
  expect(formatDifference(points, 0, 1)).toBe("igual");
});

test("writes months, quarters and days without time zones", () => {
  expect(formatPeriod("2026-01")).toBe("enero de 2026");
  expect(formatPeriod("2026-12")).toBe("diciembre de 2026");
  expect(formatPeriod("2026-Q3")).toBe("tercer trimestre de 2026");
  expect(formatRange("2020-01", "2020-06")).toBe(
    "de enero de 2020 a junio de 2020",
  );
  expect(formatRange("2020-Q1", "2020-Q2")).toBe(
    "del primer trimestre de 2020 al segundo trimestre de 2020",
  );
  expect(formatDay("2026-12-02")).toBe("2 de diciembre de 2026");
  expect(capitalise("octubre de 2026")).toBe("Octubre de 2026");
});

test("explains the flags it knows", () => {
  expect(describeFlag("b")).toBe("Ruptura de la serie");
  expect(describeFlag("bp")).toBe("bp");
  expect(["p", "Provisional", "b", null].map(isProvisional)).toEqual([
    true,
    true,
    false,
    false,
  ]);
});

test.each([
  ["2008-06", "junio de 2008"],
  ["2020-Q1", "1.er trimestre de 2020"],
  ["2008-Q2", "2.º trimestre de 2008"],
  ["2026-Q3", "3.er trimestre de 2026"],
  ["2019-Q4", "4.º trimestre de 2019"],
])("writes %s in its short form", (period, text) => {
  expect(formatShortPeriod(period)).toBe(text);
});
