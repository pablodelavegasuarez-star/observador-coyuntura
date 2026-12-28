import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "../App";
import { reloadPage } from "../reloadPage";
import { pretendApi } from "../test/api";

// The file of the chart cannot be downloaded: its import() is rejected. It is
// what happens too when the site answers with index.html instead of the file.
vi.mock("./HistoryChart", () => {
  throw new Error("Download failure of the test");
});
vi.mock("../reloadPage", () => ({ reloadPage: vi.fn() }));

pretendApi();

test("keeps the page and offers to reload if the chart file cannot be downloaded", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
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
