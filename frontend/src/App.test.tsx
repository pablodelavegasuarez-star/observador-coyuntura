import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "./App";
import { SLOW_NOTICE_MS } from "./components/Loading";
import { completeExample, jsonResponse, noDataExample } from "./test/examples";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("VITE_API_BASE_URL", "http://api.test");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function pageText(): string {
  return document.body.textContent;
}

test("shows the complete example", async () => {
  fetchMock.mockResolvedValue(jsonResponse(completeExample));
  render(<App />);

  await screen.findByRole("heading", { level: 2, name: "Tasa de paro" });
  expect(
    screen.getByRole("heading", { level: 1, name: "Observador de coyuntura" }),
  ).toBeInstanceOf(HTMLHeadingElement);
  const text = pageText();
  expect(text).toContain("21,2 % de la población activa");
  expect(text).toContain("Último mes: octubre de 2026 · Provisional");
  expect(text).toContain("Frente al mes anterior−0,3 p. p.*");
  expect(text).toContain("Frente al mismo mes del año anterior−3,6 p. p.*");
  expect(text).toContain("* Variación calculada por nosotros");
  expect(text).toContain(
    "Más alto que en el 16,8 % de los demás meses desde 2000.",
  );
  expect(text).toContain("Desestacionalizada");
  expect(text).toContain("2011-2013: de enero de 2011 a junio de 2013");
  expect(text).toContain("Definición distinta (ver metadatos): marzo de 2005");
  expect(text).toContain("2 de diciembre de 2026");
  expect(text).toContain("3 de diciembre de 2026");
  expect(screen.getByRole("link").getAttribute("href")).toBe(
    completeExample.source.url,
  );
});

test("shows the example without data", async () => {
  fetchMock.mockResolvedValue(jsonResponse(noDataExample));
  render(<App />);

  await screen.findByRole("heading", { level: 2, name: "Tasa de paro" });
  const text = pageText();
  expect(text).toContain("Sin datoÚltimo mes: octubre de 2026");
  expect(text).toContain("Frente al mes anteriorSin dato*");
  expect(text).toContain(
    "Comparación con los demás meses desde 2000: sin dato.",
  );
  expect(text).toContain("Sin dato: mayo de 2014, octubre de 2026");
  expect(text).toContain("Última actualización de la fuenteSin dato");
  expect(text).not.toContain("null");
});

test("lists every month in the table", async () => {
  fetchMock.mockResolvedValue(jsonResponse(noDataExample));
  render(<App />);

  const table = await screen.findByRole("table", { hidden: true });
  const rows = within(table).getAllByRole("row", { hidden: true });
  expect(rows).toHaveLength(noDataExample.series.length + 1);
  expect(rows[1]?.textContent).toBe("enero de 200026,5");
});

test("says that it is loading and, if it takes long, why", async () => {
  vi.useFakeTimers();
  fetchMock.mockReturnValue(new Promise(() => undefined));
  render(<App />);

  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Cargando los datos…");
  await act(() => vi.advanceTimersByTimeAsync(SLOW_NOTICE_MS));
  expect(status.textContent).toContain("alrededor de un minuto");
});

test.each<[string, Response]>([
  ["an error of the API", jsonResponse({ detail: "x" }, 503)],
  ["a malformed answer", jsonResponse({ ...completeExample, series: null })],
])("says that there is no data after %s, and retries", async (_name, bad) => {
  fetchMock.mockResolvedValueOnce(bad);
  render(<App />);

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("Datos no disponibles");

  fetchMock.mockResolvedValueOnce(jsonResponse(completeExample));
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await screen.findByRole("heading", { level: 2, name: "Tasa de paro" });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("ignores a field it does not know", async () => {
  fetchMock.mockResolvedValue(
    jsonResponse({ ...completeExample, new_field: "nuevo" }),
  );
  render(<App />);
  await screen.findByRole("heading", { level: 2, name: "Tasa de paro" });
  expect(pageText()).not.toContain("nuevo");
});
