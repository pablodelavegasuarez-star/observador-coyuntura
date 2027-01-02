import { expect, test } from "vitest";
import tokens from "./tokens.css?raw";

type Rgb = readonly [number, number, number];

function token(name: string): string {
  const value = new RegExp(`${name}:\\s*([^;]+);`).exec(tokens)?.[1];
  if (value === undefined) {
    throw new Error(`Unknown token ${name}`);
  }
  return value;
}

function hex(name: string): Rgb {
  const [, r = "", g = "", b = ""] = /^#(..)(..)(..)$/.exec(token(name)) ?? [];
  return [parseInt(r, 16), parseInt(g, 16), parseInt(b, 16)];
}

/** What the eye sees when a translucent token lies over a solid colour. */
function over(name: string, background: Rgb): Rgb {
  const [r = NaN, g = NaN, b = NaN, alpha = NaN] = (
    token(name).match(/[\d.]+/g) ?? []
  ).map(Number);
  const mix = (top: number, bottom: number): number =>
    top * alpha + bottom * (1 - alpha);
  return [mix(r, background[0]), mix(g, background[1]), mix(b, background[2])];
}

// https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
function luminance(colour: Rgb): number {
  const [r, g, b] = colour.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
function contrast(one: Rgb, other: Rgb): number {
  const [dark = NaN, light = NaN] = [luminance(one), luminance(other)].sort(
    (a, b) => a - b,
  );
  return (light + 0.05) / (dark + 0.05);
}

const TEXT = 4.5;
const GRAPHIC = 3;

const page = hex("--color-page");
const tinted = hex("--color-tinted");
const context = hex("--color-context");
const crisis = hex("--color-crisis");
const stops = ["--header-start", "--header-middle", "--header-end"].map(hex);
const darkest = stops.reduce((a, b) => (luminance(a) < luminance(b) ? a : b));
const darkestBand = over("--color-crisis-on-header", darkest);

test("the calculation matches the reference value of black on white", () => {
  expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
});

// Section 8. Changing one of these is a decision, not a detail.
test("no background of the pages is white", () => {
  expect(token("--color-page")).toBe("#fff8f2");
  expect(token("--color-tinted")).toBe("#fdefe5");
  expect(token("--color-context")).toBe("#f4e4d8");
  const uses = Object.values(styles).flatMap((css) =>
    [
      ...css.matchAll(
        /([^{}]+)\{[^{}]*background[^;]*var\(--color-white\)[^{}]*\}/g,
      ),
    ].map(([, selector]) => selector?.trim()),
  );
  expect(uses).toEqual([]);
});

test("the black is only for the name of the site, and the texts are blue", () => {
  expect(token("--color-brand")).toBe("#1c1a1e");
  expect(token("--color-text")).toBe("#1d3a66");
  const uses = Object.entries(styles)
    .filter(([file]) => file !== "./tokens.css")
    .flatMap(([, css]) =>
      [...css.matchAll(/([^{}]+)\{[^{}]*--color-brand[^{}]*\}/g)].map(
        ([, selector]) => selector?.trim(),
      ),
    );
  expect(uses).toEqual([".brand"]);
  for (const text of Object.values(code)) {
    expect(text).not.toContain("--color-brand");
  }
});

// Rule P7: blue and ochre judge only in "Dónde estamos" and in Radiografía,
// which has its own six colours.
test("the ochre can be read where it is used, and it is only in its page", () => {
  const ochre = hex("--color-bad");
  for (const name of ["--color-good-soft", "--color-bad-soft"]) {
    const soft = hex(name);
    for (const background of [soft, over("--color-map-middle", soft)]) {
      for (const text of [
        ochre,
        hex("--color-accent"),
        hex("--color-text-secondary"),
      ]) {
        expect(contrast(text, background)).toBeGreaterThanOrEqual(TEXT);
      }
    }
  }
  expect(contrast(ochre, page)).toBeGreaterThanOrEqual(TEXT);
  expect(contrast(ochre, crisis)).toBeGreaterThanOrEqual(GRAPHIC);
  expect(
    Object.entries(styles)
      .filter(([, css]) => css.includes("var(--color-bad)"))
      .map(([file]) => file),
  ).toEqual(["./situationPage.css"]);
});

// Measured in Chrome with the 11 in one group, the tallest list: phone, from
// 640 px and from 896 px. Changing the content means measuring again.
test("the map and the list keep their place at every width", () => {
  expect(
    [...tokens.matchAll(/--height-situation:\s*([^;]+);/g)].map(
      ([, value]) => value,
    ),
  ).toEqual(["65.1875rem", "63.125rem", "55.0625rem"]);
});

test("the six grades have their colours, and only in Radiografía", () => {
  const sheet = styles["./radiographyPage.css"] ?? "";
  const colours = ["#8a5a0a", "#c08a2b", "#ebd3a0", "#c3cedd", "#6f87ab"];
  for (const [index, colour] of [...colours, "#1d3a66"].entries()) {
    const grade = String(index + 1);
    expect(token(`--color-grade-${grade}`)).toBe(colour);
    expect(sheet).toMatch(
      new RegExp(
        `\\.grade-${grade} \\{\\s*--grade: var\\(--color-grade-${grade}\\);`,
      ),
    );
  }
  expect(sheet).toMatch(/\.no-grade \{\s*--grade: var\(--color-page\);/);
  // The legend and today, and the row, take their colour from there.
  expect(sheet).toMatch(/\.grade-box \{[^}]*background: var\(--grade\);/);
  expect(sheet).toMatch(/\.grade-strip rect \{\s*fill: var\(--grade\);/);
  expect(
    Object.entries(styles)
      .filter(([, css]) => css.includes("var(--color-grade-"))
      .map(([file]) => file),
  ).toEqual(["./radiographyPage.css"]);
});

// Section 8: three grades do not reach 3 over the page, so that a line that does
// goes around each box and each row.
test("the line around the grades stands out from the page", () => {
  const sheet = styles["./radiographyPage.css"] ?? "";
  expect(sheet).toMatch(
    /\.grade-box,\s*\.radiography \.grade-strip \{\s*outline: var\(--width-line\) solid var\(--color-text-secondary\);/,
  );
  expect(contrast(hex("--color-text-secondary"), page)).toBeGreaterThanOrEqual(
    GRAPHIC,
  );
});

// Measured in Chrome with the longest grades: from 320, 360, 384, 640 and 896 px.
// Changing the content means measuring again.
test("the rows of Radiografía keep their place at every width", () => {
  expect(
    [...tokens.matchAll(/--height-radiography:\s*([^;]+);/g)].map(
      ([, value]) => value,
    ),
  ).toEqual([
    "60.1875rem",
    "58.6875rem",
    "56.0625rem",
    "54.5625rem",
    "40.1875rem",
  ]);
});

const BACKGROUNDS: readonly (readonly [string, Rgb])[] = [
  ["the page", page],
  ["the blocks", tinted],
  ["the context", context],
  ["the darkest part of the header", darkest],
  ["the boxes of the header", over("--color-box-on-header", darkest)],
];

test.each(BACKGROUNDS)("the texts can be read on %s", (_name, background) => {
  for (const name of [
    "--color-text",
    "--color-text-secondary",
    "--color-accent",
  ]) {
    expect(contrast(hex(name), background)).toBeGreaterThanOrEqual(TEXT);
  }
});

test("the main text can also be read on a crisis band of the header", () => {
  expect(contrast(hex("--color-text"), darkestBand)).toBeGreaterThanOrEqual(
    TEXT,
  );
});

// The thin lines and the light end of the bar of a distance are decoration
// (section 8): the 3 is for the lines of the data, the dots and the edges of
// the buttons.
test.each([
  ["the page", page],
  ["the blocks", tinted],
  ["a crisis", crisis],
])("the lines, the dots and the buttons stand out on %s", (_name, colour) => {
  for (const name of ["--color-accent", "--color-today"]) {
    expect(contrast(hex(name), colour)).toBeGreaterThanOrEqual(GRAPHIC);
  }
});

// Measured in Chrome with the longest texts: general, computer, two columns and
// narrowest phones. Changing the content of the part means measuring again.
test("the comparison with another moment keeps its place at every width", () => {
  expect(
    [...tokens.matchAll(/--height-moment:\s*([^;]+);/g)].map(
      ([, value]) => value,
    ),
  ).toEqual(["23rem", "19.5rem", "12.0625rem", "24.3125rem"]);
});

test("on a phone, only the front page has less room between its sections", () => {
  expect(token("--space-section")).toBe("2.5rem");
  expect(token("--space-section-compact")).toBe("1.5rem");
  const uses = Object.entries(styles)
    .filter(([file]) => file !== "./tokens.css")
    .flatMap(([, css]) =>
      [...css.matchAll(/([^{}]+)\{[^{}]*--space-section-compact[^{}]*\}/g)].map(
        ([, selector]) => selector?.trim(),
      ),
    );
  expect(uses).toEqual([".front"]);
});

// Section 8. The dot lies on the band, inside the O (Brand.test.tsx).
test("the name and the dot of the brand stand out on their band", () => {
  const title = hex("--color-title-band");
  expect(contrast(hex("--color-brand"), title)).toBeGreaterThanOrEqual(TEXT);
  expect(contrast(hex("--color-today"), title)).toBeGreaterThanOrEqual(GRAPHIC);
});

test("Gloock is only used in the name of the site", () => {
  const uses = Object.entries(styles)
    .filter(([file]) => file !== "./tokens.css" && file !== "./fonts.css")
    .flatMap(([, css]) =>
      [...css.matchAll(/([^{}]+)\{[^{}]*(?:--font-brand|Gloock)[^{}]*\}/g)].map(
        ([, selector]) => selector?.trim(),
      ),
    );
  expect(uses).toEqual([".brand"]);
  for (const text of Object.values(code)) {
    expect(text).not.toMatch(/--font-brand|fontFamily/);
  }
});

test("white text can be read on the buttons", () => {
  expect(
    contrast(hex("--color-white"), hex("--color-accent")),
  ).toBeGreaterThanOrEqual(TEXT);
});

test("the line and the latest point stand out as graphics", () => {
  expect(contrast(hex("--color-accent"), darkestBand)).toBeGreaterThanOrEqual(
    GRAPHIC,
  );
  expect(contrast(hex("--color-today"), darkest)).toBeGreaterThanOrEqual(
    GRAPHIC,
  );
});

const styles = import.meta.glob<string>("./*.css", {
  query: "?raw",
  import: "default",
  eager: true,
});
const code = import.meta.glob<string>(
  ["./**/*.{ts,tsx}", "!./**/*.test.{ts,tsx}"],
  { query: "?raw", import: "default", eager: true },
);

/** Selectors whose text is of the colour of today. */
function orangeTexts(css: string): string[] {
  const rules = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .matchAll(/([^{}]+)\{([^{}]*)\}/g);
  return [...rules]
    .filter(([, , body]) =>
      /(?<![\w-])color:\s*var\(--color-today(-soft)?\)/.test(body ?? ""),
    )
    .map(([, selector]) => (selector ?? "").trim().replace(/\s+/g, " "));
}

test("finds any text in orange, also among other selectors", () => {
  expect(
    orangeTexts(
      ".a { color: var(--color-today); } @media (x) { .b, .c { top: 0; color: var(--color-today) } } .d { background: var(--color-today); border-color: var(--color-today); }",
    ),
  ).toEqual([".a", ".b, .c"]);
});

// Rule P7 of docs/diseno/especificacion-pantallas.md. On the header, 3.1:1 is
// not enough. App.test.tsx checks that this label is on the page.
test("the dark orange is only the text of «Hoy», which is on the page", () => {
  expect(Object.keys(styles)).toContain("./indicatorPage.css");
  expect(Object.values(styles).flatMap(orangeTexts)).toEqual([
    ".distance-today-label",
  ]);
  for (const text of Object.values(code)) {
    expect(text).not.toMatch(/(?<![\w-])color:\s*["'`]var\(--color-today/);
  }
  expect(contrast(hex("--color-today"), page)).toBeGreaterThanOrEqual(TEXT);
  expect(contrast(hex("--color-today"), darkest)).toBeLessThan(TEXT);
});

test("the fonts have their adjusted fallback next to them", () => {
  expect(token("--font-brand")).toMatch(/^"Gloock",\s*"Gloock Fallback",/);
  expect(token("--font-title")).toMatch(
    /^"STIX Two Text Variable",\s*"STIX Two Text Fallback",/,
  );
  expect(token("--font-body")).toMatch(
    /^"Libre Franklin Variable",\s*"Libre Franklin Fallback",/,
  );
});
