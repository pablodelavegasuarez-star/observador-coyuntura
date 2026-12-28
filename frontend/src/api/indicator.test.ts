import { describe, expect, test } from "vitest";
import {
  homeSalesExample,
  listExample,
  monthlyExample,
  noDataExample,
  quarterlyExample,
} from "../test/examples";
import { firstYear, isIndicator, isIndicatorList } from "./indicator";

// The backend tests check that the API sends exactly these examples.
test("accepts the examples of the contract", () => {
  expect(monthlyExample.frequency).toBe("M");
  expect(quarterlyExample.frequency).toBe("Q");
  for (const example of [
    monthlyExample,
    quarterlyExample,
    homeSalesExample,
    noDataExample,
  ]) {
    expect(isIndicator(example)).toBe(true);
  }
  expect(isIndicatorList(listExample)).toBe(true);
});

test("the history starts in 2000 unless the source starts later", () => {
  expect(firstYear(monthlyExample)).toBe("2000");
  expect(firstYear(homeSalesExample)).toBe("2007");
});

test("ignores unknown fields at every level", () => {
  const extra = { new_field: 1 };
  expect(
    isIndicator({
      ...monthlyExample,
      ...extra,
      latest: { ...monthlyExample.latest, ...extra },
      monthly_change: { ...monthlyExample.monthly_change, ...extra },
      series: monthlyExample.series.map((item) => ({ ...item, ...extra })),
      episodes: monthlyExample.episodes.map((item) => ({ ...item, ...extra })),
      comparisons: monthlyExample.comparisons.map((item) => ({
        ...item,
        ...extra,
      })),
      source: { ...monthlyExample.source, ...extra },
    }),
  ).toBe(true);
});

describe.each([monthlyExample, quarterlyExample])(
  "an answer with frequency $frequency",
  (example) => {
    test.each(Object.keys(example))("is rejected without %s", (field) => {
      const incomplete: Record<string, unknown> = { ...example };
      delete incomplete[field];
      expect(isIndicator(incomplete)).toBe(false);
    });
  },
);

describe("rejects", () => {
  const example = monthlyExample;
  const { latest, monthly_change: change, source, series } = example;
  const episode = example.episodes[0];
  const comparison = example.comparisons[0]!;
  test.each<[string, unknown]>([
    ["null", null],
    ["a list", []],
    ["text", "hola"],
    ["an empty name", { ...example, name: "" }],
    ["monthly data announced as quarterly", { ...example, frequency: "Q" }],
    [
      "quarterly data announced as monthly",
      { ...quarterlyExample, frequency: "M" },
    ],
    ["an unknown frequency", { ...example, frequency: "A" }],
    ["a value sent as text", { ...example, percentile: "16.8" }],
    ["a percentile with two decimals", { ...example, percentile: 16.85 }],
    ["a percentile above 100", { ...example, percentile: 100.1 }],
    ["a negative percentile", { ...example, percentile: -0.1 }],
    ["more decimals than announced", { ...example, level_decimals: 0 }],
    ["a minimum with extra decimals", { ...example, history_minimum: 20.01 }],
    ["an empty series", { ...example, series: [] }],
    ["a series that starts later", { ...example, series: series.slice(1) }],
    [
      "a late start that is not the first period",
      { ...homeSalesExample, late_start: "2007-02" },
    ],
    [
      "a series with a skipped month",
      {
        ...example,
        series: series.filter(({ period }) => period !== "2014-05"),
      },
    ],
    [
      "a series with a skipped quarter",
      {
        ...quarterlyExample,
        series: quarterlyExample.series.filter(
          ({ period }) => period !== "2014-Q2",
        ),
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
      "a change with an unknown unit",
      { ...example, monthly_change: { ...change, unit: "euros" } },
    ],
    [
      "a change that does not say who calculates it",
      { ...example, monthly_change: { ...change, calculated: null } },
    ],
    [
      "a comparison with extra decimals",
      {
        ...example,
        comparisons: [
          { ...comparison, point: { ...comparison.point, difference: 0.55 } },
        ],
      },
    ],
    [
      "a comparison without its period",
      {
        ...example,
        comparisons: [{ ...comparison, point_reference_period: null }],
      },
    ],
    ...["2010-Q5", "2010-Q0", "2010-12", "2010-T4", "2010-Q4 "].flatMap(
      (period): [string, unknown][] => [
        [
          `a quarterly comparison with the period «${period}»`,
          {
            ...quarterlyExample,
            comparisons: quarterlyExample.comparisons.map((item) => ({
              ...item,
              point_reference_period: period,
            })),
          },
        ],
        // Each limit on its own, in an order that would be right as text.
        [
          `a quarterly crisis that starts in «${period}»`,
          {
            ...quarterlyExample,
            episodes: [
              { label: "x", first_quarter: period, last_quarter: "2099-Q4" },
            ],
          },
        ],
        [
          `a quarterly crisis that ends in «${period}»`,
          {
            ...quarterlyExample,
            episodes: [
              { label: "x", first_quarter: "2000-Q1", last_quarter: period },
            ],
          },
        ],
      ],
    ),
    ...["2010-13", "2010-Q4", "2010-12-01"].flatMap(
      (period): [string, unknown][] => [
        [
          `a monthly comparison with the period «${period}»`,
          {
            ...example,
            comparisons: [{ ...comparison, point_reference_period: period }],
          },
        ],
        [
          `a monthly crisis that ends in «${period}»`,
          { ...example, episodes: [{ ...episode, last_month: period }] },
        ],
      ],
    ),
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
    expect(isIndicator(data)).toBe(false);
  });
  test.each<[string, unknown]>([
    ["null", null],
    ["an empty list", { indicators: [] }],
    ["an indicator without a name", { indicators: [{ id: "gdp" }] }],
  ])("as a list, %s", (_name, data) => {
    expect(isIndicatorList(data)).toBe(false);
  });
});
