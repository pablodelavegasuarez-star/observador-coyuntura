import { act, fireEvent, render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { MainSeries } from "../api/mainSeries";
import { lastMonthOf } from "../format/timeAxis";
import {
  averageSeries,
  confidenceSeries,
  monthlySeries,
  noDataSeries,
  quarterlySeries,
} from "../test/examples";
import PairChart from "./PairChart";

const HEIGHT = 240;
let width = 0;

// jsdom does not measure: give the chart a size so that it draws.
beforeEach(() => {
  width = 800;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(
    () => width,
  );
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(HEIGHT);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      // The library measures its texts in a span, to see if the years fit.
      return this.tagName === "SPAN"
        ? new DOMRect(0, 0, 32, 16)
        : new DOMRect(0, 0, width, HEIGHT);
    },
  );
  return () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  };
});

const OCTOBER = lastMonthOf("2026-10");
const NOVEMBER = lastMonthOf("2026-11");

function draw(data: MainSeries, end = OCTOBER): HTMLElement {
  return render(<PairChart data={data} end={end} />).container;
}

/** Where each year and each crisis fall, from side to side. */
function places(container: HTMLElement): {
  readonly years: readonly unknown[];
  readonly bands: readonly unknown[];
} {
  const years = [
    ...container.querySelectorAll(
      ".recharts-xAxis .recharts-cartesian-axis-tick-line",
    ),
  ].map((line) => line.getAttribute("x1"));
  const bands = [
    ...container.querySelectorAll(".recharts-reference-area path"),
  ].map((band) =>
    /^M\s*([\d.]+).*?h\s*([\d.]+)/.exec(band.getAttribute("d") ?? "")?.slice(1),
  );
  return { years, bands };
}

function pointX(container: HTMLElement): number {
  return Number(container.querySelector(".latest-point")?.getAttribute("cx"));
}

function strokes(container: HTMLElement): number {
  const path = container.querySelector(".recharts-line-curve");
  return path?.getAttribute("d")?.match(/M/g)?.length ?? 0;
}

// What is as wide as the contents at 390 and at 1440 px.
test.each([358, 1216])(
  "a month, a quarter and big figures share their verticals, %i px wide",
  (wide) => {
    width = wide;
    const expected = places(draw(monthlySeries));
    expect(expected.years).toHaveLength(6);
    expect(expected.bands).toHaveLength(3);
    expect(expected.bands).not.toContain(undefined);
    expect(places(draw(quarterlySeries))).toEqual(expected);
    expect(places(draw(averageSeries))).toEqual(expected);
  },
);

test("each latest point goes in its own month, on the same axis", () => {
  const october = draw(monthlySeries, NOVEMBER);
  const november = draw(confidenceSeries, NOVEMBER);
  expect(places(october)).toEqual(places(november));
  const month = (width - 60 - 16) / (NOVEMBER - lastMonthOf("2000-01"));
  expect(pointX(november)).toBeCloseTo(width - 16, 3);
  expect(pointX(november) - pointX(october)).toBeCloseTo(month, 3);
  // A third quarter, in September.
  const quarter = draw(quarterlySeries, NOVEMBER);
  expect(pointX(november) - pointX(quarter)).toBeCloseTo(2 * month, 3);
});

test("the latest point is not cut at the edge", () => {
  const container = draw(monthlySeries);
  expect(
    container.querySelector(".latest-point")?.closest("[clip-path]"),
  ).toBeNull();
});

test("what starts in December 2007 leaves its place empty since 2000", () => {
  const line = draw(averageSeries)
    .querySelector(".recharts-line-curve")
    ?.getAttribute("d");
  const start = Number(/^M([\d.]+)/.exec(line ?? "")?.[1]);
  const month = (width - 60 - 16) / (OCTOBER - lastMonthOf("2000-01"));
  expect(start).toBeCloseTo(60 + 95 * month, 1);
});

test("an empty month is a gap, and an empty latest one has no point", () => {
  expect(strokes(draw(monthlySeries))).toBe(1);
  const container = draw(noDataSeries);
  expect(strokes(container)).toBe(2);
  expect(container.querySelectorAll(".latest-point")).toHaveLength(0);
});

test("only marks the zero when the scale crosses it", () => {
  const lines = (data: MainSeries): number =>
    draw(data).querySelectorAll(".zero-line").length;
  expect(lines(quarterlySeries)).toBe(1);
  expect(lines(confidenceSeries)).toBe(1);
  expect(lines(monthlySeries)).toBe(0);
});

test("says what it shows, its latest value and its period", () => {
  expect(draw(quarterlySeries).querySelector("title")?.textContent).toBe(
    "Gráfico de líneas: PIB. Crecimiento en un año. Último dato: −0,6 % (dato provisional), tercer trimestre de 2026. Con las flechas se recorre trimestre a trimestre.",
  );
});

/** What is read after going to a period with the keyboard. */
async function readout(
  data: MainSeries,
  key: "ArrowRight" | "ArrowLeft" | "End",
): Promise<string | null> {
  const container = draw(data);
  const chart = container.querySelector("svg.recharts-surface");
  if (chart === null) {
    throw new Error("The chart was not drawn");
  }
  await act(async () => {
    fireEvent.focus(chart);
    await Promise.resolve();
  });
  await act(async () => {
    fireEvent.keyDown(chart, { key });
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  const box = container.querySelector<HTMLElement>(".recharts-tooltip-wrapper");
  return box?.style.visibility === "visible" ? box.textContent : null;
}

test("the keyboard reads each period, with the asterisk of what we calculate", async () => {
  expect(await readout(averageSeries, "ArrowRight")).toBe(
    "10.843* (calculado por nosotros)12 meses hasta enero de 2008",
  );
  expect(await readout(monthlySeries, "ArrowRight")).toBe(
    "26,2 %febrero de 2000",
  );
});

test("the keyboard says «sin dato» in an empty period", async () => {
  // The four quarters of 2000 of this example are empty.
  expect(await readout(quarterlySeries, "ArrowRight")).toBe(
    "sin datosegundo trimestre de 2000",
  );
});

test("the latest period also has its (p)", async () => {
  const short = {
    ...averageSeries,
    series: averageSeries.series.slice(-2),
  };
  expect(await readout(short, "ArrowRight")).toBe(
    "9057* (calculado por nosotros) (p)(dato provisional)12 meses hasta octubre de 2026",
  );
});
