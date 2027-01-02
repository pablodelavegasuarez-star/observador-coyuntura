// The main figure in words. As in format.ts, nothing here calculates.
import type { MainSeries } from "../api/mainSeries";
import {
  NO_DATA,
  formatCompared,
  formatNumber,
  formatPeriod,
  formatSigned,
  isProvisional,
  splitUnit,
} from "./format";

/** As in the cards (section 4.5): a change has its sign and a level does not. */
export function formatMainValue(
  value: number | null,
  data: MainSeries,
): string {
  if (value === null) {
    return NO_DATA;
  }
  const { symbol } = splitUnit(data.unit);
  const figure =
    data.measure === "yearly_change"
      ? formatSigned(value, data.decimals)
      : formatNumber(value, data.decimals);
  return `${figure}${symbol && ` ${symbol}`}`;
}

/** "octubre de 2026" or, with averages, "12 meses hasta octubre de 2026". */
export function formatMainPeriod(period: string, data: MainSeries): string {
  return formatCompared(formatPeriod(period), {
    basis: data.measure === "average" ? "average" : "point",
    frequency: data.frequency,
  });
}

/** The unit, only if the text of the measure does not say it: "Porcentaje del
    PIB" does, and "Media de 12 meses" does not. */
export function unsaidUnit(data: MainSeries): string {
  return data.measure === "average" ? splitUnit(data.unit).rest : "";
}

export function isLatestProvisional({ latest }: MainSeries): boolean {
  return latest.value !== null && isProvisional(latest.flag);
}

/** The latest value, to be read aloud, with its marks in words (rule P6). */
export function describeLatest(data: MainSeries): string {
  const { period, value } = data.latest;
  const marks = [
    value !== null && data.calculated && "calculado por nosotros",
    isLatestProvisional(data) && "dato provisional",
  ].filter((mark) => mark !== false);
  return [
    `${formatMainValue(value, data)}${marks.map((mark) => ` (${mark})`).join("")}`,
    formatMainPeriod(period, data),
  ].join(", ");
}
