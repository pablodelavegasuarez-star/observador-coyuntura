import { expect, test } from "vitest";
import contract from "../../docs/api/contrato-indicadores.md?raw";
import screens from "../../docs/diseno/especificacion-pantallas.md?raw";
import {
  INDICATOR_PAGES,
  findGroup,
  findPage,
  pagePath,
  type Page,
} from "./pages";
import { listExample } from "./test/examples";

const names = (breakdowns: boolean): [string, string][] =>
  listExample.indicators
    .filter((item) => (item.breakdown_of !== null) === breakdowns)
    .map(({ id, name }) => [id, name]);

// The list of the contract carries the real names, and the backend tests check
// that the API sends exactly that list.
test("the 15 pages and the groups have the names and order of the API", () => {
  expect(INDICATOR_PAGES).toHaveLength(15);
  expect(INDICATOR_PAGES.map(({ id, name }) => [id, name])).toEqual(
    names(false),
  );
  const groups = INDICATOR_PAGES.flatMap((page) => page.groups ?? []);
  expect(groups.slice(1).map(({ id, name }) => [id, name])).toEqual(
    names(true),
  );
});

test("every page is found at its own address, with or without final bar", () => {
  for (const page of INDICATOR_PAGES) {
    const path = pagePath(page);
    expect(path).toMatch(/^\/indicadores\/[a-z0-9-]+$/);
    expect(findPage(path)).toMatchObject({ kind: "indicator", page });
    expect(findPage(`${path}/`)).toMatchObject({ page });
  }
});

test.each<[string, Page["kind"]]>([
  ["/", "front"],
  ["", "front"],
  ["/indicadores", "index"],
  ["/indicadores/", "index"],
  ["/donde-estamos", "situation"],
  ["/donde-estamos/", "situation"],
  ["/donde-estamos/2008", "not-found"],
  ["/radiografia", "radiography"],
  ["/radiografia/", "radiography"],
  ["/radiografia/pib", "not-found"],
  ["/cara-a-cara", "face-to-face"],
  ["/cara-a-cara/", "face-to-face"],
  ["/cara-a-cara/pib", "not-found"],
  ["/indicadores/bono-a-10-anos", "not-found"],
  ["/indicadores/pib/algo", "not-found"],
  ["/portada", "not-found"],
])("%s shows the page %s", (path, kind) => {
  expect(findPage(path).kind).toBe(kind);
});

test("the group travels in the address, and an unknown one shows the total", () => {
  const page = INDICATOR_PAGES.find(({ groups }) => groups !== undefined)!;
  const groups = page.groups!;
  for (const group of groups) {
    const search = pagePath(page, group).split("?")[1] ?? "";
    expect(findGroup(groups, search)).toBe(group);
  }
  expect(findGroup(groups, "grupo=otro")?.label).toBe("Total");
});

// The space kept while it loads comes from what the contract says of each
// indicator: "Null" in a change that it does not have, and its unit.
test.each(INDICATOR_PAGES)(
  "keeps the place of the changes and the unit of $slug",
  ({ id, changes, unitLines }) => {
    const row = contract
      .split("\n")
      .find((line) => line.startsWith(`| \`${id}\` | \``));
    const [, , unit, , short, yearly] = (row ?? "").split(" | ");
    const own = [short, yearly].filter((cell) =>
      /^(Publicada|Calculada)/.test(cell ?? ""),
    );
    const missing = [short, yearly].filter((cell) => cell?.startsWith("Null"));
    expect(own.length + missing.length).toBe(2);
    expect(changes).toBe(own.length);
    expect(unitLines === 0).toBe(unit === "%");
  },
);

test("the blocks are those of the API, and each one goes together", () => {
  const blocks = INDICATOR_PAGES.map(({ block }) => block);
  expect(blocks).toEqual(
    listExample.indicators
      .filter((item) => item.breakdown_of === null)
      .map(({ block }) => block),
  );
  const changes = blocks.filter((block, index) => block !== blocks[index - 1]);
  expect(changes).toHaveLength(6);
  expect(new Set(changes).size).toBe(6);
});

test.each(INDICATOR_PAGES)(
  "the main figure of $slug is that of the specification",
  ({ name, figure }) => {
    const table = screens.slice(screens.indexOf("| Indicador en pantalla |"));
    const row = table
      .split("\n")
      .find((line) => line.startsWith(`| ${name} |`));
    expect(row?.split(" | ")[1]).toBe(
      figure === "level" ? "Nivel" : "Variación anual",
    );
  },
);
