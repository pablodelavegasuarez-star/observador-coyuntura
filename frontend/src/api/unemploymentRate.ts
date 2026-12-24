// Shape of GET /indicators/unemployment-rate and its check on arrival.
// Contract: docs/api/contrato-tasa-de-paro.md. Unknown fields are ignored.

export interface MonthlyValue {
  /** Month as text, "2026-10". Never turned into an instant with a time zone. */
  readonly period: string;
  readonly value: number | null;
  readonly flag: string | null;
}

export interface CalculatedChange {
  readonly value: number | null;
  readonly unit: string;
  readonly calculated: true;
}

export interface CrisisEpisode {
  readonly label: string;
  readonly first_month: string;
  readonly last_month: string;
}

export interface SeriesSource {
  readonly name: string;
  readonly series_code: string;
  readonly url: string;
  readonly updated_on: string | null;
  readonly fetched_on: string;
}

export interface UnemploymentRate {
  readonly id: "unemployment-rate";
  readonly name: string;
  readonly unit: string;
  readonly adjustment: string;
  readonly frequency: "M";
  readonly latest: MonthlyValue;
  readonly monthly_change: CalculatedChange;
  readonly yearly_change: CalculatedChange;
  readonly percentile: number | null;
  readonly series: readonly MonthlyValue[];
  readonly episodes: readonly CrisisEpisode[];
  readonly source: SeriesSource;
}

const FIRST_MONTH = "2000-01";
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

type Fields = Record<string, unknown>;

function isObject(data: unknown): data is Fields {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}

function isText(data: unknown): data is string {
  return typeof data === "string" && data.trim() !== "";
}

function isMonth(data: unknown): data is string {
  return typeof data === "string" && MONTH.test(data);
}

function isDay(data: unknown): data is string {
  return typeof data === "string" && DAY.test(data);
}

// The API rounds. A number with more decimals is rejected, because showing it
// would mean rounding it here.
function isOneDecimal(data: unknown): data is number {
  return (
    typeof data === "number" &&
    Number.isFinite(data) &&
    Number(data.toFixed(1)) === data
  );
}

function isMonthlyValue(data: unknown): data is MonthlyValue {
  return (
    isObject(data) &&
    isMonth(data.period) &&
    (data.value === null || isOneDecimal(data.value)) &&
    (data.flag === null || isText(data.flag))
  );
}

function isCalculatedChange(data: unknown): data is CalculatedChange {
  return (
    isObject(data) &&
    (data.value === null || isOneDecimal(data.value)) &&
    isText(data.unit) &&
    data.calculated === true
  );
}

function isEpisode(data: unknown): data is CrisisEpisode {
  return (
    isObject(data) &&
    isText(data.label) &&
    isMonth(data.first_month) &&
    isMonth(data.last_month) &&
    data.first_month <= data.last_month
  );
}

function isSource(data: unknown): data is SeriesSource {
  return (
    isObject(data) &&
    isText(data.name) &&
    isText(data.series_code) &&
    typeof data.url === "string" &&
    data.url.startsWith("https://") &&
    (data.updated_on === null || isDay(data.updated_on)) &&
    isDay(data.fetched_on)
  );
}

function monthAfter(period: string): string {
  const year = Number(period.slice(0, 4));
  const month = Number(period.slice(5));
  return month === 12
    ? `${String(year + 1)}-01`
    : `${String(year)}-${String(month + 1).padStart(2, "0")}`;
}

// Every month from 2000-01, in order and without jumps: a skipped month would
// be drawn as if the line were continuous instead of leaving a gap.
function isCompleteSeries(data: unknown): data is MonthlyValue[] {
  if (!Array.isArray(data) || data.length === 0) {
    return false;
  }
  let expected = FIRST_MONTH;
  for (const item of data as unknown[]) {
    if (!isMonthlyValue(item) || item.period !== expected) {
      return false;
    }
    expected = monthAfter(expected);
  }
  return true;
}

export function isUnemploymentRate(data: unknown): data is UnemploymentRate {
  if (
    !isObject(data) ||
    !isMonthlyValue(data.latest) ||
    !isCompleteSeries(data.series)
  ) {
    return false;
  }
  const last = data.series.at(-1);
  return (
    data.id === "unemployment-rate" &&
    isText(data.name) &&
    isText(data.unit) &&
    isText(data.adjustment) &&
    data.frequency === "M" &&
    data.latest.period === last?.period &&
    data.latest.value === last.value &&
    data.latest.flag === last.flag &&
    isCalculatedChange(data.monthly_change) &&
    isCalculatedChange(data.yearly_change) &&
    (data.percentile === null ||
      (isOneDecimal(data.percentile) &&
        data.percentile >= 0 &&
        data.percentile <= 100)) &&
    Array.isArray(data.episodes) &&
    data.episodes.every(isEpisode) &&
    isSource(data.source)
  );
}
