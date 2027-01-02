// The page of the indicator that compares averages. The API says which one it
// is (comparison_basis): no text here depends on its name.
import { render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "./App";
import { jsonResponse, pretendApi } from "./test/api";
import {
  averageMoments,
  homeSalesExample,
  monthlyExample,
} from "./test/examples";

const { answers, open } = pretendApi();
const MOMENTS = "home-sales/moments";
const MARK = "* (calculado por nosotros)";

function crises(): HTMLElement {
  return screen.getByRole("region", { name: "Hoy frente a las crisis" });
}

async function visit(slug = "compraventa-de-viviendas"): Promise<void> {
  open(`/indicadores/${slug}`);
  render(<App />);
  await screen.findByRole("heading", { name: "Hoy frente a las crisis" });
}

async function settled(): Promise<void> {
  // The first time, the file of the big chart takes longer.
  await vi.waitFor(
    () => {
      expect(document.body.textContent).not.toContain("Cargando");
    },
    { timeout: 4_000 },
  );
}

test("all its comparisons are of 12-month averages", async () => {
  await visit();
  await settled();
  const text = crises().textContent;
  expect(text).toContain(
    "Las ventas varían mucho de un mes a otro, así que comparamos medias de 12 meses. La media tarda en notar los cambios: lo último está arriba, en «Frente a hace un año».",
  );
  expect(text).toContain(
    "entre la media de los últimos 12 meses (marca naranja) y la de los 12 meses hasta justo antes de cada crisis (marca azul). Más a la derecha, una media más alta.",
  );
  expect(text).toContain("Crisis de 2008 12 meses hasta junio de 2008");
  expect(text).toContain(
    `Crisis de 2008, 12 meses hasta junio de 2008. Últimos 12 meses, 9057${MARK}. Entonces, 11.424${MARK}. 20,7 % menos${MARK} que justo antes de la crisis.`,
  );
  expect(text).toContain(`−20,7 %${MARK}frente a justo antes de la crisis`);
  expect(text).toContain(
    `de la media más baja desde 2007 (7515${MARK}) a la más alta (12.480${MARK}).`,
  );
  const labels = [...document.querySelectorAll(".distance-today-label")];
  expect(labels.map(({ textContent }) => textContent)).toEqual(
    Array(4).fill(`Últimos 12 meses 9057${MARK}`),
  );
  const moment = screen.getByRole("region", {
    name: "Compara con otro momento",
  });
  expect(moment.querySelector(".crisis-name")?.textContent).toBe(
    "12 meses hasta octubre de 2025 El momento que has elegido",
  );
  expect(moment.querySelector(".crisis-difference > span")?.textContent).toBe(
    "frente a los 12 meses hasta octubre de 2025",
  );
});

test("the four rows share the scale of the averages", async () => {
  await visit();
  await settled();
  const places = [
    ...document.querySelectorAll<HTMLElement>(".distance-today"),
  ].map(({ style }) => parseFloat(style.left));
  expect(places).toHaveLength(4);
  for (const place of places) {
    expect(place).toBeCloseTo(((9057 - 7515) / (12480 - 7515)) * 100);
  }
});

test("the big figure and its change are still those of the month", async () => {
  await visit();
  expect(document.querySelector(".latest")?.textContent).toContain("8569");
  expect(document.body.textContent).toContain("Frente a hace un año+11,7 %*");
});

test("has no section of averages, and its notice explains why", async () => {
  await visit();
  expect(screen.queryByText("¿Y si comparamos medias?")).toBeNull();
  expect(document.body.textContent).toContain(
    "por eso la variación es frente al mismo mes del año anterior, y las demás comparaciones usan medias de 12 meses.",
  );
});

test("until its scale arrives, the differences are there and the bars are not", async () => {
  let arrive = (): void => undefined;
  answers[MOMENTS] = () =>
    new Promise((resolve) => {
      arrive = () => {
        resolve(jsonResponse(averageMoments));
      };
    });
  await visit();
  expect(crises().textContent).toContain("−20,7 %");
  expect(crises().querySelectorAll(".distance")).toHaveLength(3);
  expect(crises().querySelector(".distance-gap, .distance-label")).toBeNull();
  // The place of the note, which nobody reads.
  expect(crises().querySelector(".is-waiting")?.ariaHidden).toBe("true");
  arrive();
  await settled();
  expect(crises().querySelectorAll(".distance-gap")).toHaveLength(3);
  expect(crises().querySelector(".is-waiting")).toBeNull();
});

test("if its scale fails, the two values are written without a bar", async () => {
  answers[MOMENTS] = () => jsonResponse({}, 503);
  await visit();
  await settled();
  const first = crises().querySelector(".distance")!;
  expect(first.className).toContain("without-scale");
  expect(first.textContent).toBe(
    `Últimos 12 meses 9057${MARK}Entonces 11.424${MARK}`,
  );
  expect(first.querySelector(".distance-gap, .distance-today")).toBeNull();
  expect(crises().textContent).toContain("Falta la escala de las barras");
  expect(crises().textContent).toContain(
    "La referencia de la crisis de 2012 ya estaba afectada",
  );
  expect(
    within(
      screen.getByRole("region", { name: "Compara con otro momento" }),
    ).getByRole("button", { name: /^Reintentar/ }),
  ).toBeDefined();
});

test("the API decides it, not the name of the indicator", async () => {
  answers["unemployment-rate"] = () =>
    jsonResponse({ ...monthlyExample, comparison_basis: "average" });
  await visit("tasa-de-paro");
  expect(crises().textContent).toContain("12 meses hasta junio de 2008");
  expect(crises().textContent).toContain("22,9 %");
  expect(screen.queryByText("¿Y si comparamos medias?")).toBeNull();
});

test("and with the figures, it compares one month with another", async () => {
  answers["home-sales"] = () =>
    jsonResponse({ ...homeSalesExample, comparison_basis: "point" });
  await visit();
  expect(crises().textContent).toContain("Hoy, 8569. Entonces, 12.696.");
  expect(screen.getByText("¿Y si comparamos medias?")).toBeDefined();
});

test.each(["tasa-de-paro", "pib", "inflacion"])(
  "%s still compares one figure with another",
  async (slug) => {
    await visit(slug);
    await settled();
    const labels = [...document.querySelectorAll(".distance-today-label")];
    expect(labels).toHaveLength(4);
    for (const label of labels) {
      expect(label.textContent).toMatch(/^Hoy /);
    }
    // The figures of the source have no mark: only the differences do.
    for (const bar of document.querySelectorAll(".distance")) {
      expect(bar.textContent).not.toContain("*");
    }
    expect(
      [...document.querySelectorAll(".crisis-rows ~ .note")].map(
        ({ textContent }) => textContent.includes("*"),
      ),
    ).toEqual([false]);
    expect(crises().textContent).not.toContain("medias");
    expect(crises().textContent).toContain("del mínimo desde 2000");
    expect(screen.getByText("¿Y si comparamos medias?")).toBeDefined();
  },
);
