import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { INDICATOR_PAGES } from "../pages";
import { monthlyExample, quarterlyExample } from "../test/examples";
import type { Indicator } from "../api/indicator";
import MainFigure from "./MainFigure";

const page = (figure: "level" | "yearly_change") =>
  INDICATOR_PAGES.find((item) => item.figure === figure)!;

function textOf(figure: "level" | "yearly_change", data: Indicator): string {
  const { container } = render(<MainFigure page={page(figure)} data={data} />);
  return container.textContent;
}

test("a figure calculated by us has its asterisk, also read aloud", () => {
  expect(monthlyExample.yearly_change?.calculated).toBe(true);
  expect(textOf("yearly_change", monthlyExample)).toContain(
    "−3,6 puntos* (calculado por nosotros)",
  );
});

test("a figure published by the source has none", () => {
  expect(quarterlyExample.yearly_change?.calculated).toBe(false);
  const text = textOf("yearly_change", quarterlyExample);
  expect(text).toContain("−0,6 %");
  expect(text).not.toMatch(/\*|calculado/);
});

// Rule P15: "Igual" is for what goes with the figure, never for the figure.
test("a figure of 0,0 is still a number, without sign", () => {
  const zero = { ...quarterlyExample.yearly_change!, value: 0 };
  expect(
    textOf("yearly_change", { ...quarterlyExample, yearly_change: zero }),
  ).toMatch(/^0,0 %/);
});

test("the level has none, although its change is calculated", () => {
  const text = textOf("level", monthlyExample);
  expect(text).toContain("21,2 %");
  expect(text).not.toMatch(/\*|calculado/);
});
