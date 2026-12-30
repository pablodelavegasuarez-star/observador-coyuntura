import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import App from "../App";
import { pretendApi } from "../test/api";

const { open } = pretendApi();

/** Links of the navigation with their mark for a screen reader. */
function sections(address: string): (string | null)[][] {
  open(address);
  render(<App />);
  return within(screen.getByRole("navigation", { name: "Principal" }))
    .getAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("aria-current")]);
}

// https://www.w3.org/TR/wai-aria-1.2/#aria-current: only one of the set.
test.each([
  ["/", "page", null],
  ["/indicadores", null, "page"],
  ["/indicadores/pib", null, "true"],
  ["/no-existe", null, null],
])("marks where the reader is at %s", (address, front, index) => {
  expect(sections(address)).toEqual([
    ["Portada", front],
    ["Indicadores", index],
  ]);
});

test("a screen reader hears the name of the site and not its drawing", () => {
  open("/indicadores");
  render(<App />);
  const brand = screen.getByRole("link", { name: "Observador de coyuntura" });
  expect(brand.getAttribute("href")).toBe("/");
  expect(brand.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
});

test("the dot of the brand does not touch its bands", () => {
  open("/indicadores");
  render(<App />);
  const brand = screen.getByRole("link", { name: "Observador de coyuntura" });
  const size = (item: Element | null, name: string): number =>
    Number(item?.getAttribute(name) ?? NaN);
  const dot = brand.querySelector(".brand-today");
  const bands = [...brand.querySelectorAll(".brand-band")];
  expect(bands).toHaveLength(2);
  for (const band of bands) {
    expect(size(dot, "cx") - size(dot, "r")).toBeGreaterThan(
      size(band, "x") + size(band, "width"),
    );
  }
});

test("the name goes first, over the navigation and outside of it", () => {
  open("/indicadores");
  render(<App />);
  const brand = screen.getByRole("link", { name: "Observador de coyuntura" });
  const navigation = screen.getByRole("navigation", { name: "Principal" });
  expect(navigation.contains(brand)).toBe(false);
  expect(
    brand.compareDocumentPosition(navigation) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});
