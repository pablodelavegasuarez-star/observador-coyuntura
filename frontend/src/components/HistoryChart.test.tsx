import { act, fireEvent, render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Indicator } from "../api/indicator";
import {
  homeSalesExample,
  monthlyExample,
  noDataExample,
  quarterlyExample,
} from "../test/examples";
import HistoryChart from "./HistoryChart";

const WIDTH = 800;
const HEIGHT = 320;

// jsdom does not measure: give the chart a size so that it draws. The library
// takes it from the client size of its element.
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(WIDTH);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(HEIGHT);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, WIDTH, HEIGHT),
  );
  return () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  };
});

function draw(data: Indicator): HTMLElement {
  return render(<HistoryChart data={data} />).container;
}

/** The same indicator with another figure in its last period. */
function withLatest(data: Indicator, value: number): Indicator {
  const latest = { ...data.latest, value };
  return {
    ...data,
    latest,
    series: [...data.series.slice(0, -1), latest],
  } as Indicator;
}

/** Separate strokes of the line: each "M" lifts the pen. */
function strokes(container: HTMLElement): number {
  const path = container.querySelector(".recharts-line-curve");
  return path?.getAttribute("d")?.match(/M/g)?.length ?? 0;
}

test.each([monthlyExample, quarterlyExample, homeSalesExample])(
  "names the crises and circles the point before each one: $id",
  (example) => {
    const container = draw(example);
    expect(container.querySelectorAll(".recharts-reference-area")).toHaveLength(
      3,
    );
    for (const { label } of example.episodes) {
      expect(container.textContent).toContain(label);
    }
    expect(container.querySelectorAll(".reference-point")).toHaveLength(3);
  },
);

test("leaves a gap in a month without data", () => {
  expect(strokes(draw(monthlyExample))).toBe(1);
  expect(strokes(draw(noDataExample))).toBe(2);
});

test("draws a dot for a month between two empty ones", () => {
  const series = monthlyExample.series.map((item) =>
    item.period === "2014-04" || item.period === "2014-06"
      ? { ...item, value: null }
      : item,
  );
  expect(
    draw({ ...monthlyExample, series }).querySelectorAll(
      "circle:not(.latest-point, .reference-point)",
    ),
  ).toHaveLength(1);
});

test("marks the latest month, and no other month if it is empty", () => {
  const point = draw(monthlyExample).querySelectorAll(".latest-point");
  expect(point).toHaveLength(1);
  expect(point[0]?.getAttribute("fill")).toBe("var(--color-today)");
  // The last month of this example has no data.
  expect(draw(noDataExample).querySelectorAll(".latest-point")).toHaveLength(0);
});

test.each<[string, Indicator]>([
  ["21,2 %", monthlyExample],
  ["359.294", withLatest(quarterlyExample, 359_294)],
  [
    "−1,1",
    withLatest({ ...monthlyExample, unit: "Saldo de respuestas" }, -1.1),
  ],
])("writes %s on the right of its dot, inside the drawing", (text, data) => {
  const container = draw(data);
  const label = container.querySelector(".latest-value");
  const dot = container.querySelector(".latest-point");
  expect(label?.textContent).toBe(text);
  const start = Number(label?.getAttribute("x"));
  const edge = Number(dot?.getAttribute("cx")) + Number(dot?.getAttribute("r"));
  expect(start).toBeGreaterThan(edge);
  // The bold figures are 10 px wide.
  const digits = text.replace(/\D/g, "").length;
  expect(start + digits * 10).toBeLessThan(WIDTH);
});

test("without a latest value, writes nothing next to the line", () => {
  expect(draw(noDataExample).querySelector(".latest-value")).toBeNull();
});

test("says «sin dato» when the keyboard reaches an empty month", async () => {
  const container = draw({
    ...monthlyExample,
    series: monthlyExample.series.map((item) =>
      item.period === "2000-02" ? { ...item, value: null } : item,
    ),
  });
  const chart = container.querySelector("svg.recharts-surface");
  if (chart === null) {
    throw new Error("The chart was not drawn");
  }
  await act(async () => {
    fireEvent.focus(chart);
    await Promise.resolve();
  });
  await act(async () => {
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  const tooltip = container.querySelector<HTMLElement>(
    ".recharts-tooltip-wrapper",
  );
  expect(tooltip?.textContent).toBe("sin datofebrero de 2000");
  expect(tooltip?.style.visibility).toBe("visible");
});
