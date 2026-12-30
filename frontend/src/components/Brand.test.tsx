import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import css from "../index.css?raw";
import tokens from "../tokens.css?raw";
import { pretendApi } from "../test/api";
import { addSiteStyles } from "../test/siteStyles";

const { open } = pretendApi();

// Whether the font has arrived outlives each page: every test starts anew.
beforeEach(() => {
  vi.resetModules();
});

const gloock = [{ family: "Gloock" }];

/** jsdom has no fonts: a pretend answer to asking for one. */
function pretendFonts(load: (font: string) => Promise<unknown[]>): void {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { load },
  });
}

afterEach(() => {
  Reflect.deleteProperty(document, "fonts");
});

async function openSite(address = "/"): Promise<void> {
  open(address);
  const { default: App } = await import("../App");
  render(<App />);
  // Lets the answers of the font and of the API arrive.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve));
  });
}

const brand = (): HTMLElement =>
  screen.getByRole("link", { name: "Observador de coyuntura" });
const dot = (): Element | null => brand().querySelector(".brand-dot");

test("a screen reader hears the name of the site and not its dot", async () => {
  pretendFonts(() => Promise.resolve(gloock));
  await openSite("/indicadores");
  expect(brand().getAttribute("href")).toBe("/");
  expect(dot()?.getAttribute("aria-hidden")).toBe("true");
  // The word is one piece of real text, with its O.
  expect(
    [...brand().childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent?.trim())
      .filter(Boolean),
  ).toEqual(["Observador"]);
});

test("the dot waits for the font", async () => {
  let arrive: (faces: unknown[]) => void = () => undefined;
  pretendFonts(
    () =>
      new Promise((resolve) => {
        arrive = resolve;
      }),
  );
  await openSite();
  expect(dot()).toBeNull();
  await act(async () => {
    arrive(gloock);
    await Promise.resolve();
  });
  expect(dot()).not.toBeNull();
});

test("the font it waits for is the first one of the name", async () => {
  const first = /--font-brand:\s*"([^"]+)"/.exec(tokens)?.[1];
  expect(first).toBeDefined();
  const load = vi.fn<(font: string) => Promise<unknown[]>>(() =>
    Promise.resolve(gloock),
  );
  pretendFonts(load);
  await openSite();
  expect(load).toHaveBeenCalled();
  for (const [font] of load.mock.calls) {
    expect(font.replace(/^1em /, "").replaceAll('"', "")).toBe(first);
  }
});

test("the dot is round and of the colour of today", async () => {
  const sheet = document.createElement("style");
  sheet.textContent = tokens + css;
  const today = document.createElement("i");
  today.style.backgroundColor = "var(--color-today)";
  document.head.append(sheet);
  document.body.append(today);
  try {
    pretendFonts(() => Promise.resolve(gloock));
    await openSite();
    const mark = dot();
    if (mark === null) {
      throw new Error("The brand has no dot");
    }
    const { backgroundColor, borderRadius, display } = getComputedStyle(mark);
    expect(backgroundColor).toMatch(/^rgb\(/);
    expect(backgroundColor).toBe(getComputedStyle(today).backgroundColor);
    expect(borderRadius).toBe("50%");
    // Without it, an empty span has no size.
    expect(display).toBe("inline-block");
  } finally {
    sheet.remove();
    today.remove();
  }
});

// Section 8: the name is the only text in black.
test("the name of the site keeps its black, and the rest is blue", async () => {
  const removeStyles = addSiteStyles();
  try {
    await openSite("/no-existe");
    expect(getComputedStyle(brand()).color).toBe("rgb(28, 26, 30)");
    const title = screen.getByRole("heading", { level: 1 });
    expect(getComputedStyle(title).color).toBe("rgb(29, 58, 102)");
  } finally {
    removeStyles();
  }
});

// Vitest itself fails if a rejection is left unhandled.
test.each([
  ["the font is not found", () => Promise.resolve([])],
  ["the font fails", () => Promise.reject(new Error("network"))],
  ["the browser cannot tell", undefined],
])("without a dot and without errors if %s", async (_case, load) => {
  const complain = vi.spyOn(console, "error");
  if (load) {
    pretendFonts(load);
  }
  await openSite();
  expect(brand().textContent).toBe("Observador de coyuntura");
  expect(dot()).toBeNull();
  expect(complain).not.toHaveBeenCalled();
});

test("once the font is here, the next page is drawn with its dot", async () => {
  pretendFonts(() => Promise.resolve(gloock));
  await openSite();
  const before = brand();
  expect(dot()).not.toBeNull();

  const changes = new MutationObserver(() => undefined);
  changes.observe(document.body, { childList: true, subtree: true });
  fireEvent.click(screen.getByRole("link", { name: "Indicadores" }));
  const added = changes.takeRecords().flatMap((r) => [...r.addedNodes]);
  changes.disconnect();

  expect(brand()).not.toBe(before);
  expect(dot()).not.toBeNull();
  // It came inside the new page. Added on its own, it would be a second draw.
  expect(added.some((node) => node.contains(brand()))).toBe(true);
  expect(added).not.toContain(dot());
});

// The hole of the O of Gloock 5.3.1, in em from the start of the letter and
// from the base line. Measured in Chrome on 2026-12-30.
const HOLE = { left: 0.206, right: 0.671, bottom: 0.002, top: 0.752 };

test("the dot fits in the hole of the O, in its centre", () => {
  const rule = /\.brand-dot \{([^}]*)\}/.exec(css)?.[1] ?? "";
  const em = (name: string): number =>
    Number(new RegExp(`(?:^|\\s)${name}:\\s*(-?[\\d.]+)em;`).exec(rule)?.[1]);
  const size = em("width");
  expect(size).toBe(0.27);
  expect(em("height")).toBe(size);

  const x = em("margin-left") + size / 2;
  const y = em("vertical-align") + size / 2;
  expect(x).toBeCloseTo((HOLE.left + HOLE.right) / 2, 2);
  expect(y).toBeCloseTo((HOLE.bottom + HOLE.top) / 2, 2);
  // Nearest stroke, at the sides, with room to spare.
  expect(x - size / 2 - HOLE.left).toBeGreaterThan(0.09);
  expect(HOLE.right - x - size / 2).toBeGreaterThan(0.09);
  // It takes no width: the name does not move when it appears.
  expect(em("margin-left") + size + em("margin-right")).toBeCloseTo(0, 5);
});

// Read from the rules: jsdom always has the width of a computer and no fonts.
test("in two lines, and only then, the first one is larger to end with the second", () => {
  const [phone = "", computer = ""] = css.split("@media (min-width: 56rem) {");
  const size = (rules: string, selector: string): string | undefined =>
    new RegExp(`\\n\\s*\\${selector} \\{[^}]*?\\sfont-size: ([^;]+);`).exec(
      rules,
    )?.[1];
  // Width of the second line over that of the first, in Gloock 5.3.1, up to the
  // edge of the letters. Measured in Chrome on 2026-12-30.
  expect(size(phone, ".brand")).toBe("calc(1.122 * var(--size-brand))");
  expect(size(phone, ".brand-end")).toBe("var(--size-brand)");
  expect(size(computer, ".brand")).toBe("var(--size-brand)");
});
