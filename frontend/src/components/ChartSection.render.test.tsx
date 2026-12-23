import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import { completeExample, jsonResponse } from "../test/examples";

// The file of the chart arrives, but drawing it fails.
vi.mock("./UnemploymentChart", () => ({
  default: () => {
    throw new Error("Drawing failure of the test");
  },
}));

beforeEach(() => {
  vi.stubEnv("VITE_API_BASE_URL", "http://api.test");
  vi.stubGlobal("fetch", () => Promise.resolve(jsonResponse(completeExample)));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("keeps the card if the chart fails while drawing", async () => {
  render(<App />);
  await screen.findByText("Gráfico no disponible.");
  expect(
    screen.getByRole("heading", { level: 2, name: "Tasa de paro" }),
  ).toBeTruthy();
  expect(document.body.textContent).toContain("21,2 % de la población activa");
  expect(screen.queryByRole("alert")).toBeNull();
});
