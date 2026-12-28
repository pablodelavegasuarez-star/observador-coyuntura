import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "./App";

vi.mock("./components/IndicatorScreen", () => ({
  default: () => {
    throw new Error("Rendering failure of the test");
  },
}));

test("never leaves a blank page if the screen fails to render", () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(<App />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    "Tasa de paro",
  );
  expect(screen.getByRole("link", { name: "Indicadores" })).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toContain(
    "Datos no disponibles",
  );
  vi.restoreAllMocks();
});
