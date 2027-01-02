import { describe, expect, test } from "vitest";
import {
  frontPageExample,
  homeSalesExample,
  monthlyExample,
  quarterlyExample,
} from "../test/examples";
import { changeOf, isFrontPage } from "./frontPage";

const example = frontPageExample;
const lead = example.lead!;
const [first, second] = example.unusual;
const updates = example.latest_updates;
const [question, ...others] = example.questions;

test("accepts the example of the contract, and fields it does not know", () => {
  expect(isFrontPage(example)).toBe(true);
  expect(isFrontPage({ ...example, extra: 1, lead: { ...lead, x: 1 } })).toBe(
    true,
  );
});

test("accepts a front page with nothing to highlight", () => {
  expect(
    isFrontPage({ lead: null, unusual: [], latest_updates: [], questions: [] }),
  ).toBe(true);
});

describe("rejects", () => {
  test.each<[string, unknown]>([
    ["null", null],
    ["a list", []],
    ["an answer without lead", { ...example, lead: undefined }],
    ["an answer without unusual", { ...example, unusual: undefined }],
    ["an answer without updates", { ...example, latest_updates: undefined }],
    ["an empty headline", { ...example, lead: { ...lead, headline: " " } }],
    ["an unknown change", { ...example, lead: { ...lead, change: "x" } }],
    [
      "an indicator without a page",
      { ...example, unusual: [{ ...first, id: "unemployment-rate-men" }] },
    ],
    ["the same one twice", { ...example, unusual: [first, first] }],
    ["four unusual ones", { ...example, unusual: fill(4, first) }],
    [
      "the lead among the unusual",
      { ...example, unusual: [{ ...first, id: lead.id }] },
    ],
    [
      "an unusual one without phrase",
      { ...example, unusual: [{ ...second, phrase: null }] },
    ],
    [
      "six updates",
      { ...example, latest_updates: [updates[0], ...fill(5, updates[1])] },
    ],
    [
      "a date that is not a day",
      {
        ...example,
        latest_updates: [{ ...updates[0], first_captured_on: "2026-12" }],
      },
    ],
    [
      "a first update that is not the lead",
      { ...example, latest_updates: updates.slice(1) },
    ],
    ["updates without lead", { ...example, lead: null }],
    ["an answer without questions", { ...example, questions: undefined }],
    [
      "a question about an unknown indicator",
      { ...example, questions: [{ ...question, id: "rents" }] },
    ],
    [
      "a question about a group, which has no page",
      { ...example, questions: [{ ...question, id: "unemployment-rate-men" }] },
    ],
    [
      "the same question twice",
      { ...example, questions: [question, question] },
    ],
    [
      "seven questions",
      {
        ...example,
        questions: [
          question,
          ...others,
          { ...question, id: "capacity-utilisation" },
        ],
      },
    ],
    [
      "a question without text",
      { ...example, questions: [{ ...question, question: "" }, ...others] },
    ],
    [
      "a question without answer",
      {
        ...example,
        questions: [{ ...question, answer: undefined }, ...others],
      },
    ],
    [
      "a question without the year before",
      { ...example, questions: [{ ...question, year_before: null }] },
    ],
    [
      "a year before that is not a number",
      {
        ...example,
        questions: [
          { ...question, year_before: { period: "2025-10", value: "2" } },
        ],
      },
    ],
  ])("%s", (_name, data) => {
    expect(isFrontPage(data)).toBe(false);
  });
});

/** Different indicators, so that only their number is wrong. */
function fill(count: number, item: object | undefined): object[] {
  const ids = [
    "gdp",
    "household-debt",
    "home-sales",
    "consumer-confidence",
    "capacity-utilisation",
  ];
  return ids.slice(0, count).map((id) => ({ ...item, id }));
}

test("takes the change that the front page names", () => {
  expect(changeOf(monthlyExample, "monthly_change")).toBe(
    monthlyExample.monthly_change,
  );
  expect(changeOf(quarterlyExample, "quarterly_change")).toBe(
    quarterlyExample.quarterly_change,
  );
  expect(changeOf(monthlyExample, "yearly_change")).toBe(
    monthlyExample.yearly_change,
  );
  // Never the change of another term under the wrong name.
  expect(changeOf(monthlyExample, "quarterly_change")).toBeNull();
  expect(changeOf(homeSalesExample, "monthly_change")).toBeNull();
});
