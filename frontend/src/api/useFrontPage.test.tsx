import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { INDICATOR_PAGES } from "../pages";
import { jsonResponse, pretendApi } from "../test/api";
import { exampleOf, frontPageExample } from "../test/examples";
import { INDICATORS_AT_ONCE } from "./askInTurn";
import { TIME_LIMIT_MS } from "./loadAnswer";
import { useFrontPage } from "./useFrontPage";

const { answers, asked } = pretendApi();
const times = (path: string): number =>
  asked.filter((item) => item === path).length;
const indicatorsAsked = (): string[] =>
  asked.filter((path) => path !== "front-page");
const newer = {
  ...frontPageExample,
  lead: { ...frontPageExample.lead, headline: "Otro titular" },
};

test("asks once for each indicator, and twice for the texts", async () => {
  const { result } = renderHook(() => useFrontPage());
  await waitFor(() => {
    expect(times("front-page")).toBe(2);
  });
  expect(indicatorsAsked()).toHaveLength(15);
  expect(new Set(indicatorsAsked()).size).toBe(15);
  expect(asked.at(-1)).toBe("front-page");
  expect(Object.keys(result.current.answers)).toHaveLength(15);
});

test("the four fixed ones go first, and then the highlighted ones", async () => {
  // They do not answer, so that the queue stops after the first ones.
  let release = (): void => undefined;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  for (const { id } of INDICATOR_PAGES) {
    answers[id] = async () => {
      await wait;
      return jsonResponse(exampleOf(id));
    };
  }
  const { result } = renderHook(() => useFrontPage());
  await waitFor(() => {
    expect(result.current.frontPage).toBeTruthy();
  });
  expect(indicatorsAsked()).toHaveLength(INDICATORS_AT_ONCE);
  expect(indicatorsAsked().slice(0, 4)).toEqual([
    "indicators/gdp",
    "indicators/unemployment-rate",
    "indicators/inflation",
    "indicators/household-debt",
  ]);
  release();
  await waitFor(() => {
    expect(indicatorsAsked()).toHaveLength(15);
  });
  expect(indicatorsAsked().slice(5, 7)).toEqual([
    "indicators/home-sales",
    "indicators/ten-year-bond-yield",
  ]);
});

test("if the texts have changed, reads everything once more", async () => {
  answers["front-page"] = () =>
    jsonResponse(times("front-page") === 1 ? frontPageExample : newer);
  const { result } = renderHook(() => useFrontPage());
  await waitFor(() => {
    expect(result.current.frontPage?.lead?.headline).toBe("Otro titular");
  });
  // Only once: it does not check a third time.
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  expect(indicatorsAsked()).toHaveLength(30);
  expect(times("front-page")).toBe(2);
});

test("in the second read, a failure keeps the figure that there was", async () => {
  answers["front-page"] = () =>
    jsonResponse(times("front-page") === 1 ? frontPageExample : newer);
  answers.gdp = () =>
    times("indicators/gdp") === 1
      ? jsonResponse(exampleOf("gdp"))
      : jsonResponse({}, 503);
  const { result } = renderHook(() => useFrontPage());
  await waitFor(() => {
    expect(result.current.frontPage?.lead?.headline).toBe("Otro titular");
  });
  expect(result.current.answers.gdp).toBeTruthy();
});

test("without the texts, the 15 indicators arrive", async () => {
  answers["front-page"] = () => jsonResponse({}, 503);
  const { result } = renderHook(() => useFrontPage());
  await waitFor(() => {
    expect(Object.values(result.current.answers)).toHaveLength(15);
  });
  expect(result.current.frontPage).toBeNull();
  delete answers["front-page"];
  act(() => {
    result.current.retryFrontPage();
  });
  await waitFor(() => {
    expect(result.current.frontPage).toEqual(frontPageExample);
  });
  expect(indicatorsAsked()).toHaveLength(15);
});

test("retries only the indicator that failed", async () => {
  answers.gdp = () => jsonResponse({}, 503);
  const { result } = renderHook(() => useFrontPage());
  await waitFor(() => {
    expect(times("front-page")).toBe(2);
  });
  expect(result.current.answers.gdp).toBeNull();
  delete answers.gdp;
  act(() => {
    result.current.retry("gdp");
  });
  await waitFor(() => {
    expect(result.current.answers.gdp).toBeTruthy();
  });
  expect(indicatorsAsked()).toHaveLength(16);
});

test("without connection, the 15 give up at the same time", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
  const { result } = renderHook(() => useFrontPage());
  await act(() => vi.advanceTimersByTimeAsync(TIME_LIMIT_MS + 1));
  expect(Object.values(result.current.answers)).toEqual(Array(15).fill(null));
  expect(result.current.frontPage).toBeNull();
});
