import { describe, expect, test } from "vitest";
import { completeExample, noDataExample } from "../test/examples";
import { isUnemploymentRate } from "./unemploymentRate";

const example = completeExample;

test("accepts the two examples of the contract", () => {
  expect(isUnemploymentRate(completeExample)).toBe(true);
  expect(isUnemploymentRate(noDataExample)).toBe(true);
});

test("ignores unknown fields at every level", () => {
  const extra = { new_field: 1 };
  expect(
    isUnemploymentRate({
      ...example,
      ...extra,
      latest: { ...example.latest, ...extra },
      monthly_change: { ...example.monthly_change, ...extra },
      series: example.series.map((item) => ({ ...item, ...extra })),
      episodes: example.episodes.map((item) => ({ ...item, ...extra })),
      source: { ...example.source, ...extra },
    }),
  ).toBe(true);
});

test("accepts another wording of the display texts", () => {
  expect(isUnemploymentRate({ ...example, name: "Paro" })).toBe(true);
});

test.each(Object.keys(example))("rejects an answer without %s", (field) => {
  const incomplete: Record<string, unknown> = { ...example };
  delete incomplete[field];
  expect(isUnemploymentRate(incomplete)).toBe(false);
});

describe("rejects", () => {
  const { latest, monthly_change: change, source, series } = example;
  const episode = example.episodes[0];
  test.each<[string, unknown]>([
    ["null", null],
    ["a list", []],
    ["text", "hola"],
    ["another indicator", { ...example, id: "gdp" }],
    ["an empty name", { ...example, name: "" }],
    ["another frequency", { ...example, frequency: "Q" }],
    ["a value sent as text", { ...example, percentile: "16.8" }],
    ["a number with two decimals", { ...example, percentile: 16.85 }],
    ["a percentile above 100", { ...example, percentile: 100.1 }],
    ["a negative percentile", { ...example, percentile: -0.1 }],
    ["an empty series", { ...example, series: [] }],
    ["a series that starts later", { ...example, series: series.slice(1) }],
    [
      "a series with a skipped month",
      {
        ...example,
        series: series.filter(({ period }) => period !== "2014-05"),
      },
    ],
    [
      "a latest that is not the last month",
      { ...example, latest: { ...latest, value: 9.9 } },
    ],
    [
      "a full date instead of a month",
      { ...example, latest: { ...latest, period: "2026-10-01" } },
    ],
    [
      "a change not marked as calculated",
      { ...example, monthly_change: { ...change, calculated: false } },
    ],
    [
      "an episode that ends before it starts",
      { ...example, episodes: [{ ...episode, last_month: "1999-01" }] },
    ],
    [
      "a link that is not https",
      { ...example, source: { ...source, url: "javascript:alert(1)" } },
    ],
    [
      "a download date that is not a day",
      { ...example, source: { ...source, fetched_on: null } },
    ],
  ])("%s", (_name, data) => {
    expect(isUnemploymentRate(data)).toBe(false);
  });
});
