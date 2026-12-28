import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "../App";
import { reloadPage } from "../reloadPage";
import { pretendApi } from "../test/api";

// The file of the chart cannot be downloaded: its import() is rejected. It
// happens when a new version is published while the page is open (ADR-017).
vi.mock("./HistoryChart", () => {
  throw new Error("Download failure of the test");
});
vi.mock("../reloadPage", () => ({ reloadPage: vi.fn() }));

const { open } = pretendApi();

test("keeps the page and offers to reload if the chart file cannot be downloaded", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  open("/indicadores/tasa-de-paro");
  render(<App />);
  const button = await screen.findByRole("button", {
    name: "Recargar la página",
  });
  const text = document.body.textContent;
  expect(text).toContain("No se ha podido mostrar el gráfico.");
  expect(text).toContain("21,2 %");
  expect(text).toContain("Hoy frente a las crisis");
  expect(screen.queryByRole("alert")).toBeNull();

  fireEvent.click(button);
  expect(reloadPage).toHaveBeenCalledTimes(1);
});
