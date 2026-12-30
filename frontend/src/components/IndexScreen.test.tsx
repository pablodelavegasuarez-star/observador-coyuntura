import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "../App";
import { BLOCKS, INDICATOR_PAGES, pagePath } from "../pages";
import { jsonResponse, pretendApi } from "../test/api";
import { SLOW_NOTICE_MS } from "./Loading";

const { answers, asked, open } = pretendApi();

async function visit(): Promise<void> {
  open("/indicadores");
  render(<App />);
  await vi.waitFor(() => {
    expect(document.body.textContent).not.toContain("Cargando");
  });
}

test("has all the indicators by blocks, and each one leads to its page", async () => {
  await visit();
  const title = `Los ${String(INDICATOR_PAGES.length)} indicadores`;
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(title);
  expect(document.title).toBe(`${title} · Observador de coyuntura`);
  // In the navigation the name is still the short one.
  expect(
    screen.getByRole("link", { name: "Indicadores" }).getAttribute("href"),
  ).toBe("/indicadores");
  for (const { name, pages } of BLOCKS) {
    const links = within(screen.getByRole("region", { name })).getAllByRole(
      "link",
    );
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      pages.map((page) => pagePath(page)),
    );
  }
  expect(document.querySelectorAll(".card")).toHaveLength(15);
  // It only asks for the 15, once each.
  expect([...asked].sort()).toEqual(
    INDICATOR_PAGES.map(({ id }) => `indicators/${id}`).sort(),
  );
});

test("its cards say what each one measures, and at the end are the notes", async () => {
  await visit();
  expect(document.querySelectorAll(".card .measures")).toHaveLength(15);
  expect(document.querySelector(".card .measures")?.textContent).not.toBe("");
  expect(
    screen.getAllByRole("region").map((item) => item.querySelector("h2")?.id),
  ).toEqual([...BLOCKS.map(({ anchor }) => anchor), "context-title"]);
});

test("on a phone, its notes are folded", async () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  await visit();
  const notes = screen.getByRole("region", { name: "Cómo leer estos datos" });
  expect(notes.querySelector("details")?.open).toBe(false);
});

test("the header has a link to each block of the page", async () => {
  await visit();
  const links = within(
    screen.getByRole("navigation", { name: "Bloques" }),
  ).getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "#actividad",
    "#empleo",
    "#confianza",
    "#hogares-y-credito",
    "#vivienda",
    "#mercados-y-precios",
  ]);
  for (const link of links) {
    expect(
      document.querySelector(link.getAttribute("href")!)?.textContent,
    ).toBe(link.textContent);
  }
});

test("after going to a block, the next page still opens at the top", async () => {
  await visit();
  // What a browser does with a link to a place of the same page.
  window.history.pushState(null, "", "/indicadores#vivienda");
  act(() => {
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(window.scrollTo).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("link", { name: "PIB" }));
  expect(window.location.pathname).toBe("/indicadores/pib");
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
});

test("if an indicator fails, its card says so, the others are there and it can be retried", async () => {
  answers.inflation = () => jsonResponse({}, 503);
  await visit();
  expect(document.querySelectorAll(".small-chart")).toHaveLength(14);
  delete answers.inflation;
  fireEvent.click(
    screen.getByRole("button", { name: "Reintentar: Inflación" }),
  );
  await vi.waitFor(() => {
    expect(document.querySelectorAll(".small-chart")).toHaveLength(15);
  });
});

test("while it loads, the names are there and one notice explains why", async () => {
  vi.useFakeTimers();
  for (const { id } of INDICATOR_PAGES) {
    answers[id] = () => new Promise(() => undefined);
  }
  open("/indicadores");
  render(<App />);
  expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(18);
  await act(() => vi.advanceTimersByTimeAsync(SLOW_NOTICE_MS));
  expect(screen.getAllByRole("status")).toHaveLength(1);
  expect(screen.getByRole("status").textContent).toContain(
    "alrededor de un minuto",
  );
});
