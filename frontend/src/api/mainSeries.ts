// The main figure of an indicator in every period, and its check on arrival. As
// with the indicators, unknown fields are ignored.
import {
  FIRST_PERIOD,
  PERIOD,
  hasDecimals,
  hasValidEpisodes,
  isDecimals,
  isListOf,
  isObject,
  isText,
  isWithoutJumps,
  orNull,
  type Immutable,
} from "./indicator";
import type {
  MonthlyMainSeriesResponse,
  MonthlyPoint,
  QuarterlyMainSeriesResponse,
} from "./schema";

export type MainSeries =
  Immutable<MonthlyMainSeriesResponse> | Immutable<QuarterlyMainSeriesResponse>;
/** A month or a quarter: both have the same fields. */
export type Point = Immutable<MonthlyPoint>;

/** The two shapes of the contract, told apart by the frequency. */
export function isMainSeries(data: unknown): data is MainSeries {
  if (
    !isObject(data) ||
    !isDecimals(data.decimals) ||
    (data.frequency !== "M" && data.frequency !== "Q")
  ) {
    return false;
  }
  const { frequency, latest, series } = data;
  const isValue = orNull(hasDecimals(data.decimals));
  if (
    !isListOf(series, (item) => isObject(item) && isValue(item.value)) ||
    !isObject(latest)
  ) {
    return false;
  }
  const [first, last] = [series[0], series.at(-1)];
  return (
    [data.id, data.name, data.measure_text, data.unit, data.source_name].every(
      isText,
    ) &&
    (data.measure === "level" ||
      data.measure === "yearly_change" ||
      data.measure === "average") &&
    typeof data.calculated === "boolean" &&
    isObject(first) &&
    typeof first.period === "string" &&
    PERIOD[frequency].test(first.period) &&
    first.period >= FIRST_PERIOD[frequency] &&
    isWithoutJumps(series, first.period, frequency) &&
    isObject(last) &&
    latest.period === last.period &&
    latest.value === last.value &&
    orNull(isText)(latest.flag) &&
    hasValidEpisodes(data, frequency)
  );
}

/** First year with data if the history starts after 2000 (rule P14). */
export function lateStartYear({
  series,
  frequency,
}: MainSeries): string | null {
  const first = series[0]?.period ?? FIRST_PERIOD[frequency];
  return first > FIRST_PERIOD[frequency] ? first.slice(0, 4) : null;
}
