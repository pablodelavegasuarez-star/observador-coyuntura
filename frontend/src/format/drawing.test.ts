import { expect, test } from "vitest";
import { linesOf, placeOf } from "./drawing";

test("draws from the minimum, at the bottom, to the maximum, at the top", () => {
  expect(linesOf([0, 10, 5], 0, 10)).toBe(
    "M0.00 40.00h0L50.00 0.00L100.00 20.00",
  );
});

test("an empty period cuts the line, and a lonely one is a dot", () => {
  expect(linesOf([0, null, 10, null, 0], 0, 10)).toBe(
    "M0.00 40.00h0M50.00 0.00h0M100.00 40.00h0",
  );
});

test("a flat history goes in the middle", () => {
  expect(placeOf(3, 3, 3)).toBe(0.5);
});
