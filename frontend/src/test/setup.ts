import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

// jsdom has no media queries. The tests see a computer; the ones about a phone
// say so.
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

// Unmount rendered components after each test so tests do not share DOM state.
afterEach(() => {
  cleanup();
});
