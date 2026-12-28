import { expect, test } from "vitest";
import styles from "./index.css?raw";
import frontStyles from "./frontPage.css?raw";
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
const context = hex("--color-context");
const stops = ["--header-start", "--header-middle", "--header-end"].map(hex);
const darkest = stops.reduce((a, b) => (luminance(a) < luminance(b) ? a : b));
const darkestBand = over("--color-crisis-on-header", darkest);

test("the calculation matches the reference value of black on white", () => {
  expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
});

test.each(["--color-text", "--color-text-secondary", "--color-accent"])(
  "%s can be read on white and on the darkest part of the header",
  (name) => {
    expect(contrast(hex(name), page)).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(hex(name), darkest)).toBeGreaterThanOrEqual(TEXT);
  },
);

test.each(["--color-text-secondary", "--color-accent"])(
  "%s can be read on the boxes of the header",
  (name) => {
    const box = over("--color-box-on-header", darkest);
    expect(contrast(hex(name), box)).toBeGreaterThanOrEqual(TEXT);
  },
);

test("the main text can also be read on a crisis band of the header", () => {
  expect(contrast(hex("--color-text"), darkestBand)).toBeGreaterThanOrEqual(
    TEXT,
  );
});

test.each(["--color-text", "--color-text-secondary", "--color-accent"])(
  "%s can be read on the grey of the notes",
  (name) => {
    expect(contrast(hex(name), context)).toBeGreaterThanOrEqual(TEXT);
  },
);

test("the small charts stand out on white and on a crisis", () => {
  const band = hex("--color-crisis");
  expect(contrast(hex("--color-accent"), band)).toBeGreaterThanOrEqual(GRAPHIC);
  expect(contrast(hex("--color-today"), page)).toBeGreaterThanOrEqual(GRAPHIC);
  expect(contrast(hex("--color-today"), band)).toBeGreaterThanOrEqual(GRAPHIC);
});

test("white text can be read on the buttons", () => {
  expect(contrast(page, hex("--color-accent"))).toBeGreaterThanOrEqual(TEXT);
});

test("the line and the latest point stand out as graphics", () => {
  expect(contrast(hex("--color-accent"), darkestBand)).toBeGreaterThanOrEqual(
    GRAPHIC,
  );
  expect(contrast(hex("--color-today"), darkest)).toBeGreaterThanOrEqual(
    GRAPHIC,
  );
});

// Rule P7 of docs/diseno/especificacion-pantallas.md: 3.1:1 is not enough.
test("the dark orange is never a text colour", () => {
  expect(contrast(hex("--color-today"), darkest)).toBeLessThan(TEXT);
  expect(styles + frontStyles).not.toMatch(/[^-]color:\s*var\(--color-today\)/);
});

test("the fonts have their adjusted fallback next to them", () => {
  expect(token("--font-title")).toMatch(
    /^"STIX Two Text Variable",\s*"STIX Two Text Fallback",/,
  );
  expect(token("--font-body")).toMatch(
    /^"Libre Franklin Variable",\s*"Libre Franklin Fallback",/,
  );
});
