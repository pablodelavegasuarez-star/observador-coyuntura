// A pretend API for the tests: it answers with the examples of the contract.
import { afterEach, beforeEach, vi } from "vitest";
import { exampleOf, listExample } from "./examples";

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

type Answers = Record<string, () => Response | Promise<Response>>;

/** Starts at an address, and lets a test change the answer of an indicator. */
export function pretendApi(): {
  readonly answers: Answers;
  readonly open: (address: string) => void;
} {
  const answers: Answers = {};
  beforeEach(() => {
    vi.stubEnv("VITE_API_BASE_URL", "http://api.test");
    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("fetch", (url: string) => {
      const path = url.replace("http://api.test/indicators", "");
      const id = path.slice(1);
      const body = path === "" ? listExample : exampleOf(id);
      return Promise.resolve(
        answers[id]?.() ??
          (body ? jsonResponse(body) : jsonResponse({ detail: "x" }, 404)),
      );
    });
  });
  afterEach(() => {
    for (const id of Object.keys(answers)) {
      delete answers[id];
    }
    window.history.replaceState(null, "", "/");
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  return {
    answers,
    open: (address) => {
      window.history.replaceState(null, "", address);
    },
  };
}
