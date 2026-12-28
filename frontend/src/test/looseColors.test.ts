import { expect, test } from "vitest";
import favicon from "../../public/favicon.svg?raw";
import tokens from "../tokens.css?raw";
import { findInCode, findInCss } from "./looseColors";

const COLOURS = [
  "#fff",
  "#1D3A66",
  "#1D3A6680",
  "rgb(29 58 102)",
  "rgba(178, 58, 22, .17)",
  "hsl(216, 56%, 26%)",
  "HSLA(216, 56%, 26%, .5)",
  "oklch(40% 0.1 250)",
  "white",
  "DarkOrange",
];

test.each(COLOURS)("detects %s in styles and in code", (colour) => {
  expect(findInCss(`a { border: 1px solid ${colour}; }`)).toHaveLength(1);
  expect(findInCss(`a { color: ${colour} }`)).toHaveLength(1);
  expect(findInCode(`<Line stroke="${colour}" />`)).toHaveLength(1);
  expect(findInCode(`const s = { fill: '${colour}' };`)).toHaveLength(1);
  expect(findInCode("const s = `1px ${w} " + colour + "`;")).toHaveLength(1);
});

test("accepts tokens, look-alikes, comments and visible text", () => {
  expect(
    findInCss(
      "/* red */ .red { white-space: nowrap; color: var(--color-text); }",
    ),
  ).toEqual([]);
  expect(
    findInCode('// red\n<p className="card" id="root">Una red blanca</p>'),
  ).toEqual([]);
});

const styles = import.meta.glob<string>(["../**/*.css", "!../tokens.css"], {
  query: "?raw",
  import: "default",
  eager: true,
});
const code = import.meta.glob<string>(
  ["../**/*.{ts,tsx}", "!../**/*.test.{ts,tsx}", "!./**"],
  { query: "?raw", import: "default", eager: true },
);

test("no colour is written outside tokens.css", () => {
  expect(styles["../index.css"]).toContain("var(--color-text)");
  expect(Object.keys(code)).toContain("../components/UnemploymentChart.tsx");
  const loose = [
    ...Object.entries(styles).map(([file, text]) => [file, findInCss(text)]),
    ...Object.entries(code).map(([file, text]) => [file, findInCode(text)]),
  ].filter(([, colours]) => colours?.length !== 0);
  expect(loose).toEqual([]);
});

// The tab icon is a separate document: it cannot read the variables.
test("the tab icon only uses colours of tokens.css", () => {
  const colours = favicon.match(/#[0-9a-f]{6}/gi) ?? [];
  expect(colours.length).toBeGreaterThan(0);
  for (const colour of colours) {
    expect(tokens.toLowerCase()).toContain(colour.toLowerCase());
  }
});
