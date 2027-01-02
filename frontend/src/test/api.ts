// A pretend API for the tests: it answers with the examples of the contract.
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import {
  exampleOf,
  frontPageExample,
  listExample,
  mainSeriesOf,
  momentsOf,
  situationExample,
} from "./examples";

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

type Answers = Record<string, () => Response | Promise<Response>>;

/** Starts at an address, and lets a test change the answer of an indicator, or
    of
    its moments or its main series: "gdp/moments", "gdp/main-series". */
export function pretendApi(): {
  readonly answers: Answers;
  /** The addresses asked, in order. */
  readonly asked: string[];
  readonly open: (address: string) => void;
} {
  const answers: Answers = {};
  const asked: string[] = [];
  beforeEach(() => {
    vi.stubEnv("VITE_API_BASE_URL", "http://api.test");
    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
      const path = url.replace("http://api.test/", "");
      // "" is the list; "front-page" and "situation", those two pages.
      const id = path.replace(/^indicators\/?/, "");
      asked.push(path);
      const body =
        path === "front-page"
          ? frontPageExample
          : path === "situation"
            ? situationExample
            : id === ""
              ? listExample
              : id.endsWith("/main-series")
                ? mainSeriesOf(id.replace("/main-series", ""))
                : id.endsWith("/moments")
                  ? momentsOf(id.replace("/moments", ""))
                  : exampleOf(id);
      const answer = Promise.resolve(
        answers[id]?.() ??
          (body ? jsonResponse(body) : jsonResponse({ detail: "x" }, 404)),
      );
      // As the real one: a cancelled request fails at once.
      const cancelled = new Promise<never>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Cancelled", "AbortError"));
        });
      });
      return Promise.race([answer, cancelled]);
    });
  });
  afterEach(() => {
    // Before taking away what the page uses: an answer could still arrive.
    cleanup();
    for (const id of Object.keys(answers)) {
      delete answers[id];
    }
    asked.length = 0;
    window.history.replaceState(null, "", "/");
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  return {
    answers,
    asked,
    open: (address) => {
      window.history.replaceState(null, "", address);
    },
  };
}
