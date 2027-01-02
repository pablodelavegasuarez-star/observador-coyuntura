import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import App from "../App";
import common from "../index.css?raw";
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
  ["/", "page", null, null, null, null],
  ["/indicadores", null, "page", null, null, null],
  ["/indicadores/pib", null, "true", null, null, null],
  ["/donde-estamos?momento=2008", null, null, "page", null, null],
  ["/radiografia", null, null, null, "page", null],
  ["/cara-a-cara?arriba=pib&abajo=inflacion", null, null, null, null, "page"],
  ["/no-existe", null, null, null, null, null],
])(
  "marks where the reader is at %s",
  (address, front, index, situation, radiography, face) => {
    expect(sections(address)).toEqual([
      ["Portada", front],
      ["Indicadores", index],
      ["Dónde estamos", situation],
      ["Radiografía", radiography],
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

/** jsdom draws nothing: a strip and its contents, as wide as they are told. */
function pretendStrip(strip: number, contents: number): HTMLElement {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(strip);
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(
    contents,
  );
  open("/");
  render(<App />);
  return screen.getByRole("navigation", { name: "Principal" });
}

/** The sides that fade away. */
const faded = (strip: HTMLElement): string[] =>
  ["before", "after"].filter((side) => strip.hasAttribute(`data-more-${side}`));

// Case 13 of section 12. At 320 and 390 px it is also measured in Chrome.
test.each([320, 390])(
  "at %i px, only the sides with tabs out of sight fade away",
  (width) => {
    const strip = pretendStrip(width, 600);
    expect(faded(strip)).toEqual(["after"]);
    strip.scrollLeft = 100;
    fireEvent.scroll(strip);
    expect(faded(strip)).toEqual(["before", "after"]);
    strip.scrollLeft = 600 - width;
    fireEvent.scroll(strip);
    expect(faded(strip)).toEqual(["before"]);
    strip.scrollLeft = 0;
    fireEvent.scroll(strip);
    expect(faded(strip)).toEqual(["after"]);
  },
);

test("where all the tabs fit, nothing fades away", () => {
  expect(faded(pretendStrip(1216, 1216))).toEqual([]);
});

test("each side fades only with its own mark", () => {
  const rule = (selector: string): string =>
    common.split(`\n${selector} {`)[1]?.split("}")[0] ?? "";
  expect(rule(".site-links")).not.toContain("mask");
  expect(rule(".site-links[data-more-before]")).toContain("--fade-before");
  expect(rule(".site-links[data-more-after]")).toContain("--fade-after");
});

// Case 14: under the faded side it could not be read.
test("the tab that gets the focus moves to the middle of the strip", () => {
  const strip = pretendStrip(320, 600);
  const tab = screen.getByRole("link", { name: "Cara a cara" });
  vi.spyOn(strip, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 320, 40),
  );
  vi.spyOn(tab, "getBoundingClientRect").mockReturnValue(
    new DOMRect(280, 0, 80, 40),
  );
  tab.focus();
  expect(strip.scrollLeft).toBe(160);
});
