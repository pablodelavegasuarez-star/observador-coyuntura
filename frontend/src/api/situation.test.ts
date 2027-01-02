import { expect, test } from "vitest";
import { situationExample } from "../test/examples";
import { findMoment, isSituation, momentsOf } from "./situation";

type Fields = Record<string, unknown>;

/** The example with one change made on a copy. */
function changed(change: (data: Fields) => void): Fields {
  const copy = structuredClone(situationExample) as unknown as Fields;
  change(copy);
  return copy;
}

const first = (data: Fields): Fields =>
  ((data.today as Fields).indicators as Fields[])[0]!;

test("accepts the example of the contract, also with unknown fields", () => {
  expect(isSituation(situationExample)).toBe(true);
  expect(isSituation(changed((data) => (data.new = 1)))).toBe(true);
});

test("accepts what the contract says that can be missing", () => {
  const noTrend = { position_year_before: null, position_change: null };
  expect(
    isSituation(
      changed((data) => {
        Object.assign(first(data), noTrend, { trend: null });
      }),
    ),
  ).toBe(true);
  expect(
    isSituation(
      changed((data) => {
        Object.assign(first(data), noTrend, {
          value: null,
          position: null,
          is_good: null,
          trend: null,
        });
        Object.assign(data.today as Fields, { headline: null, summary: null });
        data.quarters = [];
      }),
    ),
  ).toBe(true);
});

test.each<[string, (data: Fields) => void]>([
  ["no indicators", (data) => (data.indicators = [])],
  ["an unknown one", (data) => (first(data).id = "other")],
  ["a position over 100", (data) => (first(data).position = 100.1)],
  ["a change under −100", (data) => (first(data).position_change = -101)],
  ["a position without good or bad", (data) => (first(data).is_good = null)],
  ["good or bad without a position", (data) => (first(data).position = null)],
  ["an unknown trend", (data) => (first(data).trend = "up")],
  [
    "a trend without the position of a year before",
    (data) => (first(data).position_year_before = null),
  ],
  ["a wrong period", (data) => (first(data).period = "2026-13")],
  [
    "a count that is not a number",
    (data) => (((data.today as Fields).counts as Fields).worse = "4"),
  ],
  [
    "a moment without one of them",
    (data) => {
      ((data.today as Fields).indicators as Fields[]).pop();
    },
  ],
])("rejects %s", (_name, change) => {
  expect(isSituation(changed(change))).toBe(false);
});

test("rejects what is not an object", () => {
  expect([null, [], "x", 1].some(isSituation)).toBe(false);
});

test("the moment goes in the address, and an unknown one shows today", () => {
  const moments = momentsOf(situationExample);
  expect(moments.map(({ name }) => name)).toEqual([
    "Hoy",
    "Justo antes de 2008",
    "Justo antes de 2012",
    "Justo antes de 2020",
  ]);
  const found = (search: string): string | undefined =>
    findMoment(moments, search)?.name;
  expect(found("")).toBe("Hoy");
  expect(found("momento=2012")).toBe("Justo antes de 2012");
  expect(found("momento=1999")).toBe("Hoy");
});
