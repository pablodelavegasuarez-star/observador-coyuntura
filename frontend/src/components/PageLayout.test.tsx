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
  ["/", "page", null, null, null],
  ["/indicadores", null, "page", null, null],
  ["/indicadores/pib", null, "true", null, null],
  ["/donde-estamos?momento=2008", null, null, "page", null],
  ["/cara-a-cara?arriba=pib&abajo=inflacion", null, null, null, "page"],
  ["/no-existe", null, null, null, null],
])(
  "marks where the reader is at %s",
  (address, front, index, situation, face) => {
    expect(sections(address)).toEqual([
      ["Portada", front],
      ["Indicadores", index],
      ["Dónde estamos", situation],
      ["Cara a cara", face],
    ]);
  },
);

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
