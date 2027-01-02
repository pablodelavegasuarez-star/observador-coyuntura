import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App";

const { fail } = vi.hoisted(() => ({
  fail: (): never => {
    throw new Error("Rendering failure of the test");
  },
}));
vi.mock("./components/IndicatorScreen", () => ({ default: fail }));
vi.mock("./components/FrontPageScreen", () => ({ default: fail }));
vi.mock("./components/FaceToFaceScreen", () => ({ default: fail }));
vi.mock("./components/RadiographyScreen", () => ({ default: fail }));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

test.each([
  ["/", "La economía española, hoy"],
  ["/indicadores/tasa-de-paro", "Tasa de paro"],
  ["/radiografia", "Radiografía"],
  ["/cara-a-cara", "Elige dos indicadores y míralos juntos"],
])("never leaves %s blank if the screen fails to render", (path, name) => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  window.history.replaceState(null, "", path);
  render(<App />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(name);
  expect(screen.getByRole("link", { name: "Indicadores" })).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toContain(
    "Datos no disponibles",
  );
});
