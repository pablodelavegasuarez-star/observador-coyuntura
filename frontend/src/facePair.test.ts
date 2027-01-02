import { expect, test } from "vitest";
import {
  PROPOSED_PAIRS,
  choose,
  findPair,
  isSamePair,
  pairPath,
  type Pair,
} from "./facePair";
import { INDICATOR_PAGES } from "./pages";

const names = ({ arriba, abajo }: Pair): string =>
  `${arriba.name} / ${abajo.name}`;
const INITIAL = "Tasa de paro / Confianza del consumidor";

test.each([
  ["", INITIAL],
  ["arriba=pib&abajo=tasa-de-paro", "PIB / Tasa de paro"],
  ["arriba=tasa-de-paro&abajo=pib", "Tasa de paro / PIB"],
  ["arriba=inventado&abajo=pib", "Tasa de paro / PIB"],
  ["arriba=pib&abajo=inventado", "PIB / Confianza del consumidor"],
  ["arriba=pib", "PIB / Confianza del consumidor"],
  ["arriba=pib&abajo=pib", INITIAL],
  ["arriba=confianza-del-consumidor", INITIAL],
  ["abajo=tasa-de-paro", INITIAL],
  // The names of the address, not those of the API nor the groups.
  ["arriba=gdp&abajo=inflacion", "Tasa de paro / Inflación"],
  ["arriba=unemployment-rate-men&abajo=pib", "Tasa de paro / PIB"],
])("«%s» shows %s", (search, expected) => {
  expect(names(findPair(search))).toBe(expected);
});

test("every pair comes back from its own address", () => {
  for (const arriba of INDICATOR_PAGES) {
    for (const abajo of INDICATOR_PAGES.filter((page) => page !== arriba)) {
      const pair = { arriba, abajo };
      const search = pairPath(pair).split("?")[1] ?? "";
      expect(isSamePair(findPair(search), pair)).toBe(true);
    }
  }
});

test("the proposed pairs have the first word above", () => {
  expect(PROPOSED_PAIRS.map(({ name, pair }) => [name, names(pair)])).toEqual([
    ["Paro y confianza", INITIAL],
    ["Inflación y bono", "Inflación / Bono a 10 años"],
    ["PIB y paro", "PIB / Tasa de paro"],
    ["Bono y viviendas", "Bono a 10 años / Compraventa de viviendas"],
  ]);
});

test("choosing the one on the other side swaps them", () => {
  const pair = findPair("");
  const { arriba: unemployment, abajo: confidence } = pair;
  const swapped = { arriba: confidence, abajo: unemployment };
  expect(choose(pair, "arriba", confidence)).toEqual(swapped);
  expect(choose(pair, "abajo", unemployment)).toEqual(swapped);
  const gdp = findPair("arriba=pib").arriba;
  expect(choose(pair, "abajo", gdp)).toEqual({
    arriba: unemployment,
    abajo: gdp,
  });
});
