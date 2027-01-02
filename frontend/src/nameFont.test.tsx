import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import tokens from "./tokens.css?raw";

// The state outlives each page: every test starts anew.
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, "fonts");
});

async function show(
  load?: (font: string) => Promise<unknown[]>,
): Promise<number> {
  if (load) {
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load },
    });
  }
  const { FONT_WAIT_MS, useNameFont } = await import("./nameFont");
  const Probe = (): React.JSX.Element => <p>{useNameFont()}</p>;
  render(<Probe />);
  await act(() => vi.advanceTimersByTimeAsync(0));
  return FONT_WAIT_MS;
}

const state = (): string | null => screen.getByRole("paragraph").textContent;

test("waits for the font of the names, which is the first one of its token", async () => {
  const load = vi.fn<(font: string) => Promise<unknown[]>>(() =>
    Promise.resolve([{}]),
  );
  await show(load);
  expect(state()).toBe("arrived");
  const family = /--font-body:\s*("[^"]+")/.exec(tokens)?.[1];
  expect(load.mock.calls[0]?.[0]).toBe(`600 1em ${String(family)}`);
});

test("a font that arrives too late changes nothing", async () => {
  let arrive: (faces: unknown[]) => void = () => undefined;
  const limit = await show(
    () =>
      new Promise((resolve) => {
        arrive = resolve;
      }),
  );
  expect(state()).toBe("waiting");
  await act(() => vi.advanceTimersByTimeAsync(limit));
  expect(state()).toBe("late");
  await act(async () => {
    arrive([{}]);
    await Promise.resolve();
  });
  expect(state()).toBe("late");
});

test.each([
  ["is not found", () => Promise.resolve([])],
  ["fails", () => Promise.reject(new Error("network"))],
  ["cannot be asked for", undefined],
])("the names do not wait if the font %s", async (_case, load) => {
  await show(load);
  expect(state()).toBe("late");
});
