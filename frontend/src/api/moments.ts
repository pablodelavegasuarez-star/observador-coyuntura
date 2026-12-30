// Today against every other period, and its check on arrival. As with the
// indicators, unknown fields are ignored.
import {
  PERIOD,
  hasDecimals,
  isChangeUnit,
  isComparisonBasis,
  isDecimals,
  isListOf,
  isObject,
  isText,
  isWithoutJumps,
  orNull,
  periodAfter,
  type Check,
  type Immutable,
} from "./indicator";
import type {
  MonthlyMoment,
  MonthlyMomentsResponse,
  QuarterlyMomentsResponse,
} from "./schema";

export type Moments =
  Immutable<MonthlyMomentsResponse> | Immutable<QuarterlyMomentsResponse>;
/** A month or a quarter: both have the same fields. */
export type Moment = Immutable<MonthlyMoment>;

/** From the oldest one to the most recent one, up to the one before today. */
function hasValidList(
  moments: readonly unknown[],
  current: string,
  frequency: Moments["frequency"],
): boolean {
  const [first, last] = [moments[0], moments.at(-1)];
  if (!isObject(first) || !isObject(last)) {
    return moments.length === 0;
  }
  return (
    isWithoutJumps(moments, String(first.period), frequency) &&
    periodAfter(String(last.period), frequency) === current
  );
}

/** The two shapes of the contract, told apart by the frequency. */
export function isMoments(data: unknown): data is Moments {
  if (
    !isObject(data) ||
    !isDecimals(data.level_decimals) ||
    !isDecimals(data.change_decimals) ||
    (data.frequency !== "M" && data.frequency !== "Q")
  ) {
    return false;
  }
  const { frequency, current, moments } = data;
  const isLevel = orNull(hasDecimals(data.level_decimals));
  const isDifference = orNull(hasDecimals(data.change_decimals));
  const isPeriod: Check = (period) =>
    typeof period === "string" && PERIOD[frequency].test(period);
  if (
    !isObject(current) ||
    !isPeriod(current.period) ||
    !isLevel(current.value) ||
    !isListOf(
      moments,
      (item) =>
        isObject(item) &&
        isPeriod(item.period) &&
        isLevel(item.value) &&
        isDifference(item.difference) &&
        // A difference needs its two values.
        (item.difference === null ||
          (item.value !== null && current.value !== null)),
    )
  ) {
    return false;
  }
  // A record has to be somewhere: today or one of the list.
  const isRecord: Check = (record) =>
    isObject(record) &&
    (record.is_current === true
      ? record.period === current.period
      : record.is_current === false &&
        moments.some(
          (item) => isObject(item) && item.period === record.period,
        ));
  return (
    isText(data.id) &&
    isText(data.unit) &&
    isComparisonBasis(data.basis) &&
    isChangeUnit(data.difference_unit) &&
    isLevel(data.minimum) &&
    isLevel(data.maximum) &&
    orNull(isRecord)(data.highest) &&
    orNull(isRecord)(data.lowest) &&
    hasValidList(moments, String(current.period), frequency)
  );
}

/** The one of that period or, if it is not in the list, the nearest one: as
    there are no jumps, the first or the last. */
export function nearestMoment(
  { moments }: Moments,
  period: string,
): Moment | undefined {
  const list: readonly Moment[] = moments;
  const first = list[0];
  return first !== undefined && period < first.period
    ? first
    : (list.find((item) => item.period === period) ?? list.at(-1));
}

/** "2026-10" -> "2025-10"; "2026-Q3" -> "2025-Q3" */
export function yearBefore(period: string): string {
  return `${String(Number(period.slice(0, 4)) - 1)}${period.slice(4)}`;
}
