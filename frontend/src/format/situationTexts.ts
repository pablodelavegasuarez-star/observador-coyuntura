// Texts of "Dónde estamos". They come from "is_good" and "trend", never from
// comparing the rounded numbers.
import type { Situation } from "../api/indicator";
import type { Standing } from "../api/situation";

export const TREND_TEXTS = {
  better: "a mejor",
  same: "casi igual",
  worse: "a peor",
} as const satisfies Record<NonNullable<Standing["trend"]>, string>;

export function goodOrBad(isGood: boolean): string {
  return isGood ? "bien" : "mal";
}

/** "4 empeoran", "1 empeora", "ninguno empeora" */
export function countText(count: number, one: string, many: string): string {
  return count === 0
    ? `ninguno ${one}`
    : `${String(count)} ${count === 1 ? one : many}`;
}

/** Whether the history still says what the fixed text about 2007 tells. Once
    the source revises its data, or without one of the 11, it could be false. */
export function isTextOf2007True({ indicators, quarters }: Situation): boolean {
  const counts = quarters.find(({ period }) => period === "2007-Q4")?.counts;
  return (
    indicators.length === 11 && counts?.better === 0 && counts.worse === 10
  );
}
