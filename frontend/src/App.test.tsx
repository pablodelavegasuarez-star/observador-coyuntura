import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "./App";
import { SLOW_NOTICE_MS } from "./components/Loading";
import { INDICATOR_PAGES, pagePath } from "./pages";
import { jsonResponse, pretendApi } from "./test/api";
import {
  homeSalesExample,
  monthlyExample,
  noDataExample,
  quarterlyExample,
} from "./test/examples";

const { answers, open } = pretendApi();

function pageText(): string {
  return document.body.textContent;
}

/** Opens an address and waits for the data. */
async function visit(address: string): Promise<string> {
  open(address);
  render(<App />);
  await screen.findByRole("heading", { name: "Hoy frente a las crisis" });
  return pageText();
}

function heading(): HTMLElement {
  return screen.getByRole("heading", { level: 1 });
}

test("shows a monthly indicator whole", async () => {
  const text = await visit("/indicadores/tasa-de-paro");
  expect(heading().textContent).toBe("Tasa de paro");
  expect(document.title).toBe("Tasa de paro · Observador de coyuntura");
  expect(text).toContain("21,2 %");
  expect(text).toContain("Octubre de 202621,2 %");
  expect(text).toContain("de la población activaFrente al mes anterior");
  expect(text).toContain(
    "Frente al mes anterior−0,3 puntos* (calculado por nosotros) (p)(dato provisional)",
  );
  expect(text).toContain("Frente a hace un año−3,6 puntos*");
  expect(text).toContain(
    "Ha sido más bajo en el 16,8 % de los meses desde 2000.",
  );
  expect(text).toContain("del mínimo desde 2000 (20,0 %) al máximo (26,5 %)");
  expect(text).toContain(
    "Hoy, 21,2 %. Entonces, 22,2 %. 1,0 puntos menos* (calculado por nosotros)",
  );
  expect(text).toContain("Crisis de 20201,4 puntos más*");
  expect(text).toContain(
    "Los últimos meses pueden cambiarSon estimaciones provisionales: Eurostat las calcula",
  );
  expect(text).toContain("(p) Dato provisional: la fuente puede revisarlo.");
  expect(text).toContain("2011-2013: de enero de 2011 a junio de 2013");
  expect(
    screen.getByRole("region", { name: "Qué datos hemos usado" }).textContent,
  ).toContain(
    "FuenteEurostat: tabla de datos (en inglés)Serieune_rt_m.M.SA.TOTAL.PC_ACT.T.ESActualizado por la fuente2 de diciembre de 2026Descargado por nosotros3 de diciembre de 2026",
  );
  expect(text).not.toContain("p. p.");
});

test("shows a quarterly indicator with the changes of the source", async () => {
  const text = await visit("/indicadores/pib");
  expect(heading().textContent).toBe("PIB");
  expect(text).toContain("ActividadPIB");
  expect(text).toContain("144.980");
  expect(text).toContain("Tercer trimestre de 2026");
  // Published by the source: provisional, but not calculated by us.
  expect(text).toContain("Frente al trimestre anterior−0,9 % (p)");
  expect(text).toContain("Frente a hace un año−0,6 %");
  expect(text).toContain("de los trimestres desde 2000");
  expect(text).toContain("la media de los últimos 4 trimestres");
  expect(text).toContain("36,6 % más*");
});

test("does not show a change that the indicator does not have", async () => {
  const text = await visit("/indicadores/compraventa-de-viviendas");
  expect(text).not.toContain("Frente al mes anterior");
  expect(text).toContain("Frente a hace un año+11,7 %*");
  expect(text).toContain("Datos desde 2007.");
  expect(text).toContain("de los meses desde 2007");
  expect(text).toContain("INE: tabla de datos");
});

test("says «sin dato» instead of zero, and does not go back a month", async () => {
  answers["unemployment-rate"] = () => jsonResponse(noDataExample);
  const text = await visit("/indicadores/tasa-de-paro");
  expect(text).toContain("Octubre de 2026sin datode la población activa");
  expect(text).toContain("Frente al mes anteriorsin dato");
  expect(text).toContain("Posición en su historia: sin dato.");
  expect(text).toContain("Hoy, sin dato. Entonces, 22,2 %.");
  expect(text).toContain("Sin dato: mayo de 2014, octubre de 2026");
  expect(text).toContain("Actualizado por la fuenteSin dato");
  expect(text).not.toMatch(/null|NaN/);
});

test("explains the flag of the latest value, and joins long runs", async () => {
  const series = quarterlyExample.series.map((item) => ({
    ...item,
    flag: "e",
  }));
  answers.gdp = () =>
    jsonResponse({
      ...quarterlyExample,
      series,
      latest: { ...quarterlyExample.latest, flag: "e" },
    });
  const text = await visit("/indicadores/pib");
  expect(text).toContain("Marca de la fuente en el último datoEstimado.");
  expect(text).toContain(
    "Estimado: del primer trimestre de 2000 al tercer trimestre de 2026",
  );
});

test("opens the Banco de España in a new window", async () => {
  answers["ten-year-bond-yield"] = () =>
    jsonResponse({
      ...homeSalesExample,
      id: "ten-year-bond-yield",
      technical_name: "Nombre largo",
      source: {
        ...homeSalesExample.source,
        name: "Banco de España",
        updated_on: null,
      },
    });
  const text = await visit("/indicadores/bono-del-estado");
  const link = screen.getByRole("link", { name: /^Banco de España/ });
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.textContent).toContain("se abre en una ventana nueva");
  expect(text).toContain(
    "Actualizado por la fuenteEl Banco de España no publica la fechaDescargado por nosotros3 de diciembre de 2026",
  );
  expect(text).toContain("Nombre técnico: Nombre largo.");
  expect(text).toContain("(la prima de riesgo)");
});

test("is read in this order: figure, chart, crises and how to read it", async () => {
  await visit("/indicadores/tasa-de-paro");
  expect(
    screen
      .getAllByRole("heading", { level: 2 })
      .map(({ textContent }) => textContent),
  ).toEqual([
    "Evolución",
    "Hoy frente a las crisis",
    "Cómo leer este dato",
    "¿Y si comparamos medias?",
    "Qué datos hemos usado",
  ]);
  const text = pageText();
  expect(text.indexOf("Octubre de 202621,2 %")).toBeLessThan(
    text.indexOf("Evolución"),
  );
});

test("the only text in orange is on white", async () => {
  await visit("/indicadores/pib");
  const labels = document.querySelectorAll(".distance-today-label");
  expect(labels).toHaveLength(3);
  for (const label of labels) {
    expect(label.closest(".page-header, .page-context")).toBeNull();
  }
});

test("folds the data of the chart in one line", async () => {
  await visit("/indicadores/pib");
  const line = screen.getByText("Ver los datos del gráfico");
  const fold = line.closest("details");
  expect(line.tagName).toBe("SUMMARY");
  expect(fold?.open).toBe(false);
  for (const text of [
    "Crisis señaladas",
    "Avisos sobre los datos",
    "Ver todos los datos en una tabla",
  ]) {
    expect(fold?.contains(screen.getByText(text))).toBe(true);
  }
});

test("lists every period in the table", async () => {
  await visit("/indicadores/pib");
  const rows = within(screen.getByRole("table", { hidden: true })).getAllByRole(
    "row",
    { hidden: true },
  );
  expect(rows).toHaveLength(quarterlyExample.series.length + 1);
  expect(rows[1]?.textContent).toBe("primer trimestre de 2000100.000");
});

test.each(INDICATOR_PAGES)("$slug has its page", async (page) => {
  await visit(pagePath(page));
  expect(heading().textContent).toBe(page.name);
});

test("changes the whole page with the group and keeps focus and place", async () => {
  answers["unemployment-rate-men"] = () =>
    jsonResponse({
      ...monthlyExample,
      id: "unemployment-rate-men",
      history_minimum: 6.1,
    });
  await visit("/indicadores/tasa-de-paro");
  const men = screen.getByRole("link", { name: /^Hombres/ });
  expect(men.textContent).toContain("21,2 %");
  men.focus();
  fireEvent.click(men);

  expect(window.location.pathname + window.location.search).toBe(
    "/indicadores/tasa-de-paro?grupo=hombres",
  );
  expect(heading().textContent).toBe("Tasa de paro de hombres");
  expect(document.title).toContain("Tasa de paro de hombres");
  expect(pageText()).toContain("del mínimo desde 2000 (6,1 %)");
  expect(document.activeElement).toBe(men);
  expect(men.getAttribute("aria-current")).toBe("true");
  expect(window.scrollTo).not.toHaveBeenCalled();
  expect(
    screen.getAllByRole("status").map(({ textContent }) => textContent),
  ).toContain("Tasa de paro de hombres: 21,2 %, octubre de 2026");
});

test("opens the group of the address", async () => {
  await visit("/indicadores/tasa-de-paro?grupo=menores-de-25");
  expect(heading().textContent).toBe("Tasa de paro de menores de 25 años");
  expect(pageText()).toContain("La escala de este gráfico es distinta");
});

test("if a group fails the others go on, and it can be retried", async () => {
  answers["unemployment-rate-women"] = () => jsonResponse({}, 503);
  await visit("/indicadores/tasa-de-paro");
  const women = screen.getByRole("link", { name: /^Mujeres/ });
  expect(women.textContent).toContain("no disponible");
  expect(screen.queryByRole("alert")).toBeNull();

  fireEvent.click(women);
  expect(screen.getByRole("alert").textContent).toContain(
    "Datos no disponibles",
  );
  delete answers["unemployment-rate-women"];
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await screen.findByRole("heading", { name: "Hoy frente a las crisis" });
  expect(women.textContent).toContain("21,2 %");
});

test("on another page, the focus goes to its heading", async () => {
  await visit("/indicadores/pib");
  expect(document.activeElement).toBe(document.body);
  fireEvent.click(screen.getByRole("link", { name: "Indicadores" }));
  expect(document.activeElement).toBe(heading());
  expect(heading().textContent).toBe("Indicadores");
  expect(document.title).toBe("Indicadores · Observador de coyuntura");
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
});

test("the index has the 15 by blocks, and leads to them", async () => {
  open("/indicadores");
  render(<App />);
  await screen.findByRole("heading", { name: "Mercados y precios" });
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(6);
  const links = within(screen.getByRole("main")).getAllByRole("listitem");
  expect(links).toHaveLength(15);
  fireEvent.click(screen.getByRole("link", { name: "PIB" }));
  await screen.findByRole("heading", { name: "Hoy frente a las crisis" });
  expect(window.location.pathname).toBe("/indicadores/pib");
});

test("the index can be retried", async () => {
  answers[""] = () => jsonResponse({}, 500);
  open("/indicadores");
  render(<App />);
  await screen.findByRole("alert");
  delete answers[""];
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await screen.findByRole("link", { name: "Inflación" });
});

test("an unknown address says so and links to the indicators", () => {
  open("/indicadores/otro");
  render(<App />);
  expect(heading().textContent).toBe("Página no encontrada");
  expect(
    screen
      .getByRole("link", { name: "Ver los indicadores" })
      .getAttribute("href"),
  ).toBe("/indicadores");
});

test("says that it is loading and, if it takes long, why", async () => {
  vi.useFakeTimers();
  answers.gdp = () => new Promise(() => undefined);
  open("/indicadores/pib");
  render(<App />);
  expect(heading().textContent).toBe("PIB");
  expect(pageText()).toContain("Cargando los datos…");
  await act(() => vi.advanceTimersByTimeAsync(SLOW_NOTICE_MS));
  expect(pageText()).toContain("alrededor de un minuto");
});

test.each<[string, unknown]>([
  ["a malformed answer", { ...quarterlyExample, series: null }],
  ["the answer of another indicator", monthlyExample],
])("does not show %s", async (_name, body) => {
  answers.gdp = () => jsonResponse(body);
  open("/indicadores/pib");
  render(<App />);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Datos no disponibles",
  );
  expect(pageText()).toContain("Gráfico no disponible.");
});
