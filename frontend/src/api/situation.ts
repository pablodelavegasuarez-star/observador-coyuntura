// How the economy is, today and just before each crisis, and its check on
// arrival. As with the indicators, unknown fields are ignored.
import { pageOf } from "../pages";
import {
  hasDecimals,
  isListOf,
  isObject,
  isText,
  orNull,
  type Check,
  type Immutable,
  type Situation,
} from "./indicator";
import type {
  IndicatorSituation,
  SituationCounts,
  SituationResponse,
} from "./schema";

export type Counts = Immutable<SituationCounts>;
export type Standing = Immutable<IndicatorSituation>;

/** Today or just before a crisis, with the text of its button. */
export interface SituationMoment extends Immutable<SituationResponse["today"]> {
  readonly name: string;
  /** Value of "momento" in the address; null for today. */
  readonly parameter: string | null;
}

/** With a place in the map: it has position and trend. */
export interface Placeable extends Standing {
  readonly position: number;
  readonly position_year_before: number;
  readonly position_change: number;
  readonly is_good: boolean;
  readonly trend: NonNullable<Standing["trend"]>;
}

export function isPlaceable(item: Standing): item is Placeable {
  return item.position !== null && item.trend !== null;
}

const isCount: Check = (data) => Number.isInteger(data) && Number(data) >= 0;
const isQuarter: Check = (data) =>
  typeof data === "string" && /^\d{4}-Q[1-4]$/.test(data);
const isPeriod: Check = (data) =>
  isQuarter(data) ||
  (typeof data === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(data));
const isPosition = between(0, 100);
const isChange = between(-100, 100);

function between(minimum: number, maximum: number): Check {
  return (data) =>
    hasDecimals(1)(data) && Number(data) >= minimum && Number(data) <= maximum;
}

const isCounts: Check = (data) =>
  isObject(data) &&
  [
    data.good,
    data.bad,
    data.with_position,
    data.better,
    data.worse,
    data.same,
    data.with_trend,
  ].every(isCount);

/** One with a page: without it there would be nowhere to link to. */
const isNamed: Check = (data) =>
  isObject(data) &&
  isText(data.name) &&
  pageOf(data.id as Standing["id"]) !== undefined;

const isStanding: Check = (data) => {
  if (!isObject(data) || !isPeriod(data.period)) {
    return false;
  }
  const { position, is_good, trend } = data;
  return (
    orNull(isPosition)(position) &&
    (position === null ? is_good === null : typeof is_good === "boolean") &&
    (trend === null ||
      (["better", "worse", "same"].includes(String(trend)) &&
        position !== null &&
        isPosition(data.position_year_before) &&
        isChange(data.position_change)))
  );
};

export function isSituation(data: unknown): data is Situation {
  if (!isObject(data) || !isListOf(data.indicators, isNamed)) {
    return false;
  }
  const ids = data.indicators.map((item) => isObject(item) && item.id);
  const isMoment: Check = (moment) =>
    isObject(moment) &&
    orNull(isText)(moment.headline) &&
    orNull(isText)(moment.summary) &&
    isCounts(moment.counts) &&
    isListOf(moment.indicators, isStanding) &&
    // The same ones, in the same order: the names are only in the first list.
    moment.indicators.length === ids.length &&
    moment.indicators.every(
      (item, index) => isObject(item) && item.id === ids[index],
    );
  return (
    ids.length > 0 &&
    new Set(ids).size === ids.length &&
    isListOf(data.not_judged, isNamed) &&
    isListOf(
      data.episodes,
      (item) =>
        isObject(item) &&
        isText(item.label) &&
        isQuarter(item.first_quarter) &&
        isQuarter(item.last_quarter),
    ) &&
    isMoment(data.today) &&
    isListOf(
      data.before_crises,
      (item) => isObject(item) && isText(item.label) && isMoment(item),
    ) &&
    isListOf(
      data.quarters,
      (item) =>
        isObject(item) && isQuarter(item.period) && isCounts(item.counts),
    )
  );
}

/** Today and each crisis, in the order of the buttons. */
export function momentsOf(data: Situation): readonly SituationMoment[] {
  return [
    { ...data.today, name: "Hoy", parameter: null },
    ...data.before_crises.map((item) => ({
      ...item,
      name: `Justo antes de ${item.label}`,
      parameter: item.label,
    })),
  ];
}

/** The moment of the address; an unknown one shows today. */
export function findMoment(
  moments: readonly SituationMoment[],
  search: string,
): SituationMoment | undefined {
  const parameter = new URLSearchParams(search).get("momento");
  return moments.find((item) => item.parameter === parameter) ?? moments[0];
}
