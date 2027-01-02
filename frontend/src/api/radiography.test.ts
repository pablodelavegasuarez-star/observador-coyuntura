import { expect, test } from "vitest";
import { situationExample } from "../test/examples";
import type { Situation } from "./indicator";
import { hasGrades } from "./radiography";
import { isSituation } from "./situation";

type Fields = Record<string, unknown>;

/** The example with one change made on a copy. */
function changed(change: (data: Fields) => void): Situation {
  const copy = structuredClone(situationExample) as unknown as Fields;
  change(copy);
  return copy as unknown as Situation;
}

const today = (data: Fields): Fields =>
  ((data.today as Fields).indicators as Fields[])[0]!;
const quarter = (data: Fields): Fields => (data.quarters as Fields[])[0]!;
const inQuarter = (data: Fields): Fields[] =>
  quarter(data).indicators as Fields[];
const grades = (data: Fields): Fields[] => data.grades as Fields[];

test("accepts the example of the contract, also with what can be missing", () => {
  expect(hasGrades(situationExample)).toBe(true);
  expect(
    hasGrades(
      changed((data) => {
        Object.assign(today(data), { grade: null, grade_text: null });
        inQuarter(data)[0]!.grade = null;
      }),
    ),
  ).toBe(true);
  expect(hasGrades(changed((data) => (data.quarters = [])))).toBe(true);
});

test.each<[string, (data: Fields) => void]>([
  ["no legend", (data) => delete data.grades],
  ["five grades", (data) => grades(data).pop()],
  ["a grade twice", (data) => (grades(data)[0]!.grade = 2)],
  ["a grade without text", (data) => (grades(data)[0]!.text = "")],
  [
    "today without the fields",
    (data) => {
      delete today(data).grade;
      delete today(data).grade_text;
    },
  ],
  ["a grade of today without text", (data) => (today(data).grade_text = null)],
  ["a text without grade", (data) => (today(data).grade = null)],
  ["the text of another grade", (data) => (today(data).grade_text = "Bien")],
  ["a quarter without indicators", (data) => delete quarter(data).indicators],
  ["a quarter with one less", (data) => inQuarter(data).pop()],
  ["a quarter in another order", (data) => inQuarter(data).reverse()],
  ["a grade 0", (data) => (inQuarter(data)[0]!.grade = 0)],
  ["a grade 2.5", (data) => (inQuarter(data)[0]!.grade = 2.5)],
  ["a quarter without a grade", (data) => delete inQuarter(data)[0]!.grade],
])("rejects %s, which the common check lets through", (_name, change) => {
  const data = changed(change);
  expect(hasGrades(data)).toBe(false);
  expect(isSituation(data)).toBe(true);
});
