import { act, fireEvent, render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { MonthlyValue } from "../api/unemploymentRate";
import { completeExample, noDataExample } from "../test/examples";
import UnemploymentChart from "./UnemploymentChart";

// jsdom does not measure: give the chart a size so that it draws.
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 800, 320),
  );
  return () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  };
});

function draw(series: readonly MonthlyValue[]): HTMLElement {
  return render(
    <UnemploymentChart series={series} episodes={completeExample.episodes} />,
  ).container;
}

/** Separate strokes of the line: each "M" lifts the pen. */
function strokes(container: HTMLElement): number {
  const path = container.querySelector(".recharts-line-curve");
  return path?.getAttribute("d")?.match(/M/g)?.length ?? 0;
}

test("names the three crises over their bands", () => {
  const container = draw(completeExample.series);
  expect(container.querySelectorAll(".recharts-reference-area")).toHaveLength(
    3,
  );
  for (const { label } of completeExample.episodes) {
    expect(container.textContent).toContain(label);
  }
});

test("leaves a gap in a month without data", () => {
  expect(strokes(draw(completeExample.series))).toBe(1);
  expect(strokes(draw(noDataExample.series))).toBe(2);
});

test("draws a dot for a month between two empty ones", () => {
  const series = completeExample.series.map((item) =>
    item.period === "2014-04" || item.period === "2014-06"
      ? { ...item, value: null }
      : item,
  );
  expect(
    draw(series).querySelectorAll("circle:not(.latest-point)"),
  ).toHaveLength(1);
});

test("marks the latest month, and no other month if it is empty", () => {
  const point = draw(completeExample.series).querySelectorAll(".latest-point");
  expect(point).toHaveLength(1);
  expect(point[0]?.getAttribute("fill")).toBe("var(--color-today)");
  // The last month of this example has no data.
  expect(
    draw(noDataExample.series).querySelectorAll(".latest-point"),
  ).toHaveLength(0);
});

test("says «Sin dato» when the keyboard reaches an empty month", async () => {
  const container = draw(
    completeExample.series.map((item) =>
      item.period === "2000-02" ? { ...item, value: null } : item,
    ),
  );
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
  expect(tooltip?.textContent).toBe("Sin datofebrero de 2000");
  expect(tooltip?.style.visibility).toBe("visible");
});
