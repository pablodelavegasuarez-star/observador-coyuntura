import { expect, test } from "vitest";
import answer from "../../../docs/api/examples/indicator-monthly.fictitious.json";
import { isUnemploymentRate } from "./unemploymentRate";

// The backend tests check that the API sends exactly this example.
test("accepts the answer of the contract of the 18 indicators", () => {
  expect(answer.id).toBe("unemployment-rate");
  expect(isUnemploymentRate(answer)).toBe(true);
});
