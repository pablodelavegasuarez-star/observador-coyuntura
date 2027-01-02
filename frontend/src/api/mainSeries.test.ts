import { expect, test } from "vitest";
import { describeLatest, unsaidUnit } from "../format/mainSeries";
import {
  averageSeries,
  confidenceSeries,
  mainSeriesOf,
  monthlySeries,
  noDataSeries,
  quarterlySeries,
} from "../test/examples";
import { INDICATOR_PAGES } from "../pages";
import { isMainSeries, lateStartYear } from "./mainSeries";

test.each([
  monthlySeries,
  quarterlySeries,
  averageSeries,
  confidenceSeries,
  noDataSeries,
])("accepts the example of $id", (example) => {
  expect(isMainSeries(example)).toBe(true);
});

test("the local example has an answer for the 15 indicators", () => {
  for (const { id, name } of INDICATOR_PAGES) {
    const data = mainSeriesOf(id);
    expect(isMainSeries(data)).toBe(true);
    expect(data).toMatchObject({ id, name });
  }
});

test.each<[string, object]>([
  ["another frequency", { frequency: "A" }],
  ["an unknown measure", { measure: "other" }],
  ["no text of the measure", { measure_text: "" }],
  ["more decimals than announced", { decimals: 0 }],
  ["no mark of who calculates", { calculated: null }],
  ["an empty history", { series: [] }],
  [
    "a skipped month",
    { series: monthlySeries.series.filter((_item, index) => index !== 5) },
  ],
  ["a value that is text", { series: [{ period: "2000-01", value: "1" }] }],
  ["a latest value of another period", { latest: monthlySeries.series[0] }],
  [
    "a latest value that is not that of the history",
    { latest: { ...monthlySeries.latest, value: 99 } },
  ],
  ["a crisis without its dates", { episodes: [{ label: "2008" }] }],
  ["quarters in a monthly series", { series: quarterlySeries.series }],
])("rejects %s", (_name, change) => {
  expect(isMainSeries({ ...monthlySeries, ...change })).toBe(false);
});

test("rejects a history from before 2000", () => {
  const before = { period: "1999-12", value: 1 };
  const series = [before, ...monthlySeries.series];
  expect(isMainSeries({ ...monthlySeries, series })).toBe(false);
});

test("only says since when if it starts late", () => {
  expect(lateStartYear(averageSeries)).toBe("2007");
  expect(lateStartYear(monthlySeries)).toBeNull();
  expect(lateStartYear(quarterlySeries)).toBeNull();
});

test("says the latest value aloud with its marks in words", () => {
  expect(describeLatest(quarterlySeries)).toBe(
    "−0,6 % (dato provisional), tercer trimestre de 2026",
  );
  expect(describeLatest(averageSeries)).toBe(
    "9057 (calculado por nosotros) (dato provisional), 12 meses hasta octubre de 2026",
  );
  expect(describeLatest(noDataSeries)).toBe("sin dato, octubre de 2026");
});

test("a change has its sign, and if it is 0,0, none", () => {
  const withValue = (value: number): string =>
    describeLatest({
      ...quarterlySeries,
      latest: { ...quarterlySeries.latest, value, flag: null },
    });
  expect(withValue(2.7)).toMatch(/^\+2,7 %,/);
  expect(withValue(0)).toMatch(/^0,0 %,/);
});

test("only writes the unit that the text of the measure does not say", () => {
  expect(unsaidUnit(averageSeries)).toBe("Número de viviendas");
  expect(unsaidUnit(monthlySeries)).toBe("");
  expect(unsaidUnit(confidenceSeries)).toBe("");
});
