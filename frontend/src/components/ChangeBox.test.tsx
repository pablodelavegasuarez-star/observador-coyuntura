import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import type { IndicatorChange } from "../api/indicator";
import { monthlyExample } from "../test/examples";
import ChangeBox from "./ChangeBox";

const change: IndicatorChange = {
  ...monthlyExample.yearly_change!,
  flag: null,
};

function draw(
  shown: IndicatorChange | null,
  flag: string | null = null,
): HTMLElement {
  return render(
    <ChangeBox
      term="Frente a hace un año"
      change={shown}
      data={{ ...monthlyExample, latest: { ...monthlyExample.latest, flag } }}
    />,
  ).container;
}

test.each([
  [0.1, "up", "+0,1 puntos"],
  [-0.8, "down", "−0,8 puntos"],
  [0, "equal", "0,0 puntos"],
])("%d has its symbol, hidden from a screen reader", (value, shape, text) => {
  const box = draw({ ...change, value });
  const symbol = box.querySelector("svg");
  expect(symbol?.dataset.shape).toBe(shape);
  expect(symbol?.getAttribute("aria-hidden")).toBe("true");
  expect(box.textContent).toBe(
    `Frente a hace un año${text}* (calculado por nosotros)`,
  );
});

test.each([null, { ...change, value: null }])(
  "without a value says «sin dato», without symbol or marks",
  (shown) => {
    const box = draw(shown, "p");
    expect(box.textContent).toBe("Frente a hace un añosin dato");
    expect(box.querySelector("svg")).toBeNull();
  },
);

test.each([
  { calculated: true, level: "p", own: null, marked: true },
  { calculated: true, level: null, own: "p", marked: false },
  { calculated: false, level: null, own: "p", marked: true },
  { calculated: false, level: "p", own: null, marked: false },
])(
  "calculated: $calculated, level: $level, own: $own -> (p): $marked",
  ({ calculated, level, own, marked }) => {
    const text = draw({ ...change, calculated, flag: own }, level).textContent;
    expect(text.includes("(p)")).toBe(marked);
    expect(text.includes("*")).toBe(calculated);
  },
);
