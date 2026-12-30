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
  [0.1, "+0,1 puntos"],
  [-0.8, "−0,8 puntos"],
  [0, "Igual"],
])(
  "%d has its sign, or says «Igual», also for a screen reader, and no symbol",
  (value, text) => {
    const box = draw({ ...change, value });
    expect(box.querySelector("svg")).toBeNull();
    expect(
      box.querySelector(".change-value")?.closest("[aria-hidden]"),
    ).toBeNull();
    expect(box.textContent).toBe(
      `Frente a hace un año${text}* (calculado por nosotros)`,
    );
  },
);

test.each([null, { ...change, value: null }])(
  "without a value says «sin dato», without marks",
  (shown) => {
    const box = draw(shown, "p");
    expect(box.textContent).toBe("Frente a hace un añosin dato");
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
