// The pair of "Cara a cara": section 11 of
// docs/diseno/especificacion-pantallas.md.
import type { IndicatorId } from "./api/indicator";
import { FACE_PATH, INDICATOR_PAGES, type IndicatorPage } from "./pages";

/** The place of each one, with its name in the address. */
export type Side = "arriba" | "abajo";
export type Pair = Readonly<Record<Side, IndicatorPage>>;

function pageWithId(id: IndicatorId): IndicatorPage {
  const page = INDICATOR_PAGES.find((item) => item.id === id);
  if (page === undefined) {
    throw new Error(`No page for ${id}`);
  }
  return page;
}

function pairOf(upper: IndicatorId, lower: IndicatorId): Pair {
  return { arriba: pageWithId(upper), abajo: pageWithId(lower) };
}

const INITIAL_PAIR = pairOf("unemployment-rate", "consumer-confidence");

/** The first word of each name goes above. */
export const PROPOSED_PAIRS: readonly {
  readonly name: string;
  readonly pair: Pair;
}[] = [
  { name: "Paro y confianza", pair: INITIAL_PAIR },
  {
    name: "Inflación y bono",
    pair: pairOf("inflation", "ten-year-bond-yield"),
  },
  { name: "PIB y paro", pair: pairOf("gdp", "unemployment-rate") },
  {
    name: "Bono y viviendas",
    pair: pairOf("ten-year-bond-yield", "home-sales"),
  },
];

/** The same indicators in the same places. */
export function isSamePair(one: Pair, other: Pair): boolean {
  return one.arriba === other.arriba && one.abajo === other.abajo;
}

/** The pair of the address. What is missing or unknown is that of the initial
    pair; if both end up the same, the whole initial pair. */
export function findPair(search: string): Pair {
  const parameters = new URLSearchParams(search);
  const find = (side: Side): IndicatorPage =>
    INDICATOR_PAGES.find(({ slug }) => slug === parameters.get(side)) ??
    INITIAL_PAIR[side];
  const pair = { arriba: find("arriba"), abajo: find("abajo") };
  return pair.arriba === pair.abajo ? INITIAL_PAIR : pair;
}

export function pairPath({ arriba, abajo }: Pair): string {
  return `${FACE_PATH}?arriba=${arriba.slug}&abajo=${abajo.slug}`;
}

/** Choosing the one on the other side swaps them. */
export function choose(pair: Pair, side: Side, page: IndicatorPage): Pair {
  const other = side === "arriba" ? "abajo" : "arriba";
  return pair[other] === page
    ? { arriba: pair.abajo, abajo: pair.arriba }
    : { ...pair, [side]: page };
}
