// An indicator as the screen reads it, and its check on arrival. The types
// come from the contract through schema.ts, which is generated (ADR-016). They
// disappear when compiling, so what really arrives is still checked here.
// Unknown fields are ignored.
import type {
  Change,
  ComparisonResult,
  FrontPageResponse,
  IndicatorListResponse,
  IndicatorSource,
  IndicatorSummary,
  MonthlyCrisisComparison,
  MonthlyIndicatorResponse,
  MonthlyObservation,
  QuarterlyIndicatorResponse,
  SituationResponse,
} from "./schema";

/** The generator cannot write "readonly"; this adds it at every level. */
export type Immutable<T> = { readonly [Key in keyof T]: Immutable<T[Key]> };

export type IndicatorId = IndicatorSummary["id"];
export type Frequency = IndicatorSummary["frequency"];
export type Indicator =
  Immutable<MonthlyIndicatorResponse> | Immutable<QuarterlyIndicatorResponse>;
export type FrontPage = Immutable<FrontPageResponse>;
export type Situation = Immutable<SituationResponse>;
export type IndicatorList = Immutable<IndicatorListResponse>;
/** A month or a quarter: both have the same fields. */
export type Observation = Immutable<MonthlyObservation>;
export type IndicatorChange = Immutable<Change>;
export type Difference = Immutable<ComparisonResult>;
export type CrisisComparison = Immutable<MonthlyCrisisComparison>;
export type SeriesSource = Immutable<IndicatorSource>;

/** Crisis with the names of its limits common to months and quarters. */
export interface Episode {
  readonly label: string;
  readonly first: string;
  readonly last: string;
}

/** Change from the month or the quarter before; null if it has none (R2). */
export function shortChange(data: Indicator): IndicatorChange | null {
  return data.frequency === "M" ? data.monthly_change : data.quarterly_change;
}

type WithEpisodes =
  | Pick<Extract<Indicator, { frequency: "M" }>, "frequency" | "episodes">
  | Pick<Extract<Indicator, { frequency: "Q" }>, "frequency" | "episodes">;

export function crisisEpisodes(data: WithEpisodes): readonly Episode[] {
  return data.frequency === "M"
    ? data.episodes.map(({ label, first_month, last_month }) => ({
        label,
        first: first_month,
        last: last_month,
      }))
    : data.episodes.map(({ label, first_quarter, last_quarter }) => ({
        label,
        first: first_quarter,
        last: last_quarter,
      }));
}

/** The main comparison with a crisis, which the API decides: its figures, or
    the averages of the last 12 months. */
export function mainComparison(
  data: Indicator,
  comparison: Pick<CrisisComparison, Indicator["comparison_basis"]>,
): Difference {
  return comparison[data.comparison_basis];
}

/** First year with data: 2000, or later if the source starts later (R5). */
export function firstYear(data: Indicator): string {
  return (data.late_start ?? FIRST_PERIOD[data.frequency]).slice(0, 4);
}

export const FIRST_PERIOD = { M: "2000-01", Q: "2000-Q1" } as const;
export const PERIOD = {
  M: /^\d{4}-(0[1-9]|1[0-2])$/,
  Q: /^\d{4}-Q[1-4]$/,
} as const;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export type Fields = Record<string, unknown>;
export type Check = (data: unknown) => boolean;

export function isObject(data: unknown): data is Fields {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}

export function isText(data: unknown): data is string {
  return typeof data === "string" && data.trim() !== "";
}

export function isDay(data: unknown): boolean {
  return typeof data === "string" && DAY.test(data);
}

export function isListOf(data: unknown, check: Check): data is unknown[] {
  return Array.isArray(data) && data.every(check);
}

export function orNull(check: Check): Check {
  return (data) => data === null || check(data);
}

// The API rounds. A number with more decimals than announced is rejected,
// because showing it would mean rounding it here.
export function hasDecimals(decimals: number): Check {
  return (data) =>
    typeof data === "number" &&
    Number.isFinite(data) &&
    Number(data.toFixed(decimals)) === data;
}

export function isDecimals(data: unknown): data is number {
  return data === 0 || data === 1 || data === 2;
}

function isPercentile(data: unknown): boolean {
  return hasDecimals(1)(data) && Number(data) >= 0 && Number(data) <= 100;
}

export function isChangeUnit(data: unknown): boolean {
  return data === "%" || data === "p. p." || data === "puntos";
}

export function isComparisonBasis(data: unknown): boolean {
  return data === "point" || data === "average";
}

function isChange(decimals: number): Check {
  return (data) =>
    isObject(data) &&
    orNull(hasDecimals(decimals))(data.value) &&
    isChangeUnit(data.unit) &&
    typeof data.calculated === "boolean" &&
    orNull(isText)(data.flag) &&
    orNull(isPercentile)(data.percentile);
}

function isSource(data: unknown): boolean {
  return (
    isObject(data) &&
    isText(data.name) &&
    isText(data.series_code) &&
    typeof data.url === "string" &&
    data.url.startsWith("https://") &&
    orNull(isDay)(data.updated_on) &&
    isDay(data.fetched_on)
  );
}

export function periodAfter(period: string, frequency: Frequency): string {
  const year = Number(period.slice(0, 4));
  if (frequency === "Q") {
    const quarter = Number(period.slice(6));
    return quarter === 4
      ? `${String(year + 1)}-Q1`
      : `${String(year)}-Q${String(quarter + 1)}`;
  }
  const month = Number(period.slice(5));
  return month === 12
    ? `${String(year + 1)}-01`
    : `${String(year)}-${String(month + 1).padStart(2, "0")}`;
}

function isObservation(isPeriod: Check, isLevel: Check): Check {
  return (data) =>
    isObject(data) &&
    isPeriod(data.period) &&
    orNull(isLevel)(data.value) &&
    orNull(isText)(data.flag);
}

// Every period from the first one, in order and without jumps: a skipped one
// would be drawn as if the line were continuous instead of leaving a gap.
export function isWithoutJumps(
  series: readonly unknown[],
  start: string,
  frequency: Frequency,
): boolean {
  let expected = start;
  return series.every((item) => {
    const matches = isObject(item) && item.period === expected;
    expected = periodAfter(expected, frequency);
    return matches;
  });
}

/** The crises, with their limits in the frequency of the series. */
export function hasValidEpisodes(data: Fields, frequency: Frequency): boolean {
  const [first, last] =
    frequency === "M"
      ? ["first_month", "last_month"]
      : ["first_quarter", "last_quarter"];
  const isPeriod: Check = (period) =>
    typeof period === "string" && PERIOD[frequency].test(period);
  return isListOf(
    data.episodes,
    (item) =>
      isObject(item) &&
      isText(item.label) &&
      isPeriod(item[first]) &&
      isPeriod(item[last]) &&
      String(item[first]) <= String(item[last]),
  );
}

function hasValidDates(data: Fields, frequency: Frequency): boolean {
  const isPeriod: Check = (period) =>
    typeof period === "string" && PERIOD[frequency].test(period);
  const isLevel = hasDecimals(Number(data.level_decimals));
  const { late_start: lateStart, latest, series } = data;
  if (
    !orNull(isPeriod)(lateStart) ||
    !isObservation(isPeriod, isLevel)(latest) ||
    !isListOf(series, isObservation(isPeriod, isLevel)) ||
    series.length === 0
  ) {
    return false;
  }
  const start =
    typeof lateStart === "string" ? lateStart : FIRST_PERIOD[frequency];
  const end = series.at(-1);
  return (
    start >= FIRST_PERIOD[frequency] &&
    isWithoutJumps(series, start, frequency) &&
    isObject(latest) &&
    isObject(end) &&
    latest.period === end.period &&
    latest.value === end.value &&
    latest.flag === end.flag &&
    hasValidEpisodes(data, frequency) &&
    isListOf(
      data.comparisons,
      (item) => isObject(item) && isPeriod(item.point_reference_period),
    )
  );
}

function hasValidComparisons(data: Fields): boolean {
  const isLevel = orNull(hasDecimals(Number(data.level_decimals)));
  const isDifference = orNull(hasDecimals(Number(data.change_decimals)));
  const isResult: Check = (result) =>
    isObject(result) &&
    isLevel(result.reference) &&
    isLevel(result.current) &&
    isDifference(result.difference) &&
    isChangeUnit(result.unit);
  return isListOf(
    data.comparisons,
    (item) =>
      isObject(item) &&
      isText(item.label) &&
      isResult(item.average) &&
      isResult(item.point),
  );
}

/** The two shapes of the contract, told apart by the frequency. */
export function isIndicator(data: unknown): data is Indicator {
  if (
    !isObject(data) ||
    !isDecimals(data.level_decimals) ||
    !isDecimals(data.change_decimals) ||
    (data.frequency !== "M" && data.frequency !== "Q")
  ) {
    return false;
  }
  const isLevel = orNull(hasDecimals(data.level_decimals));
  const isAnyChange = orNull(isChange(data.change_decimals));
  return (
    [
      data.id,
      data.name,
      data.what_it_measures,
      data.block,
      data.unit,
      data.adjustment,
    ].every(isText) &&
    orNull(isText)(data.technical_name) &&
    orNull(isText)(data.breakdown_of) &&
    isAnyChange(
      data.frequency === "M" ? data.monthly_change : data.quarterly_change,
    ) &&
    isAnyChange(data.yearly_change) &&
    orNull(isPercentile)(data.percentile) &&
    isLevel(data.history_minimum) &&
    isLevel(data.history_maximum) &&
    isSource(data.source) &&
    isComparisonBasis(data.comparison_basis) &&
    hasValidComparisons(data) &&
    hasValidDates(data, data.frequency)
  );
}
