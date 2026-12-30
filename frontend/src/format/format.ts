// Spanish formatting only: nothing here calculates or rounds. The API sends
// numbers already rounded, and the check on arrival enforces it.
import type {
  Difference,
  Frequency,
  Indicator,
  IndicatorChange,
} from "../api/indicator";

const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;
const QUARTER_NAMES = ["primer", "segundo", "tercer", "cuarto"] as const;

// Codes of the sources, from the table in docs/api/contrato-indicadores.md.
const FLAG_MEANINGS: ReadonlyMap<string, string> = new Map([
  ["b", "Ruptura de la serie"],
  ["c", "Confidencial"],
  ["d", "Definición distinta (ver metadatos)"],
  ["e", "Estimado"],
  ["f", "Previsión"],
  ["n", "No significativo"],
  ["p", "Provisional"],
  ["u", "Fiabilidad baja"],
  ["z", "No aplicable"],
]);

export const NO_DATA = "sin dato";

/** Singular and plural of the periods of a series. */
export const PERIOD_WORDS = {
  M: { one: "mes", many: "meses", inAYear: 12 },
  Q: { one: "trimestre", many: "trimestres", inAYear: 4 },
} as const satisfies Record<Frequency, unknown>;

function withMinusSign(text: string): string {
  return text.replace("-", "−");
}

/** 10 with one decimal -> "10,0" */
export function formatNumber(value: number, decimals: number): string {
  return withMinusSign(
    value.toLocaleString("es-ES", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }),
  );
}

/** 0.3 -> "+0,3"; -0.3 -> "−0,3"; 0 -> "0,0" */
export function formatSigned(value: number, decimals: number): string {
  const text = formatNumber(value, decimals);
  return value > 0 ? `+${text}` : text;
}

/** On screen, percentage points are just "puntos" (rule P13). */
export function formatUnit(unit: IndicatorChange["unit"]): string {
  return unit === "p. p." ? "puntos" : unit;
}

/** "% del PIB" -> the "%" goes with the figure and "del PIB" below it. */
export function splitUnit(unit: string): { symbol: string; rest: string } {
  if (!unit.startsWith("%")) {
    return { symbol: "", rest: unit };
  }
  const rest = unit.slice(1).trim();
  return { symbol: "%", rest: /^\((.*)\)$/.exec(rest)?.[1] ?? rest };
}

/** A level with its "%" if it has one: "10,3 %", "359.294". */
export function formatLevel(
  value: number | null,
  data: { readonly unit: string; readonly level_decimals: number },
): string {
  if (value === null) {
    return NO_DATA;
  }
  const { symbol } = splitUnit(data.unit);
  return `${formatNumber(value, data.level_decimals)}${symbol && ` ${symbol}`}`;
}

/** Units of the API that are long, or that do not read as a sentence, with the
    words of section 4.4 of the specification of the screens. */
export const SHORT_UNITS: ReadonlyMap<string, (figure: string) => string> =
  new Map([
    [
      "Millones de euros, volúmenes encadenados (referencia 2020)",
      (figure) => `${figure} millones de euros`,
    ],
    ["Índice, 2021 = 100", (figure) => `índice ${figure} (2021 = 100)`],
    ["Saldo de respuestas", (figure) => `${figure} puntos`],
    ["% (tasa interanual)", (figure) => `${figure} anual`],
    ["% de la renta disponible bruta", (figure) => `${figure} de la renta`],
    ["Número de viviendas", (figure) => `${figure} viviendas`],
  ]);

/** A level with its short unit: "359.294 millones de euros", "10,3 % de la
    población activa", "56.427 viviendas al mes de media". */
export function formatLevelWithUnit(
  value: number | null,
  data: {
    readonly unit: string;
    readonly level_decimals: number;
    readonly basis: Indicator["comparison_basis"];
  },
): string {
  const figure = formatLevel(value, data);
  if (value === null) {
    return figure;
  }
  const { rest } = splitUnit(data.unit);
  const text =
    SHORT_UNITS.get(data.unit)?.(figure) ?? `${figure}${rest && ` ${rest}`}`;
  return keepTogether(
    data.basis === "average" ? `${text} al mes de media` : text,
  );
}

/** A change or a difference on screen (rule P15): "−0,5 puntos", or "Igual" if
    what is shown would be 0,0. */
export function formatChange(
  value: number,
  unit: IndicatorChange["unit"],
  decimals: number,
): string {
  return value === 0
    ? "Igual"
    : `${formatSigned(value, decimals)} ${formatUnit(unit)}`;
}

/** What follows a change in the cards: "−0,8 puntos" goes with "en un mes", and
    "Igual" with "que hace un mes". */
export function formatTerm(value: number | null, span: string): string {
  return value === 0 ? `que hace ${span}` : `en ${span}`;
}

/** With words, only for a sentence read aloud: "0,5 puntos menos". */
export function formatDifference(
  { unit }: Pick<Difference, "unit">,
  difference: number,
  decimals: number,
): string {
  if (difference === 0) {
    return "igual";
  }
  const amount = formatNumber(difference, decimals).replace("−", "");
  return `${amount} ${formatUnit(unit)} ${difference > 0 ? "más" : "menos"}`;
}

/** "2026-10" -> "octubre de 2026"; "2026-Q3" -> "tercer trimestre de 2026" */
export function formatPeriod(period: string): string {
  const year = period.slice(0, 4);
  if (period[5] === "Q") {
    const name = QUARTER_NAMES[Number(period[6]) - 1] ?? "";
    return `${name} trimestre de ${year}`;
  }
  return `${MONTH_NAMES[Number(period.slice(5, 7)) - 1] ?? ""} de ${year}`;
}

/** "2026-10" -> "octubre de 2026"; "2026-Q3" -> "3.er trimestre de 2026" */
export function formatShortPeriod(period: string): string {
  if (period[5] !== "Q") {
    return formatPeriod(period);
  }
  const quarter = period.slice(6);
  const ending = quarter === "1" || quarter === "3" ? ".er" : ".º";
  return `${quarter}${ending} trimestre de ${period.slice(0, 4)}`;
}

/** What is compared: the figure of a period, or the average that ends in it. */
export interface Measure {
  readonly basis: Indicator["comparison_basis"];
  readonly frequency: Frequency;
}

function yearOfPeriods(frequency: Frequency): string {
  const { inAYear, many } = PERIOD_WORDS[frequency];
  return `${String(inAYear)} ${many}`;
}

/** The mark of today: "Hoy" or, with averages, "Últimos 12 meses". */
export function currentLabel({ basis, frequency }: Measure): string {
  return basis === "point" ? "Hoy" : `Últimos ${yearOfPeriods(frequency)}`;
}

/** "febrero de 2013" or, with averages, "12 meses hasta febrero de 2013". The
    period comes already written, short or whole. */
export function formatCompared(
  period: string,
  { basis, frequency }: Measure,
): string {
  return basis === "point"
    ? period
    : `${yearOfPeriods(frequency)} hasta ${period}`;
}

/** The same, after a difference: "frente a febrero de 2013", "frente al 2.º
    trimestre de 2013", "frente a los 12 meses hasta febrero de 2013" and, if it
    is the same (rule P15), "que en febrero de 2013". */
export function formatAgainst(
  period: string,
  measure: Measure,
  isSame: boolean,
): string {
  const compared = formatCompared(period, measure);
  if (measure.basis === "average") {
    return `${isSame ? "que en" : "frente a"} los ${compared}`;
  }
  if (measure.frequency === "Q") {
    return `${isSame ? "que en el" : "frente al"} ${compared}`;
  }
  return `${isSame ? "que en" : "frente a"} ${compared}`;
}

/** "2013-02" -> "Febrero"; "2013-Q2" -> "2.º trimestre" */
export function formatPartOfYear(period: string): string {
  return capitalise(formatShortPeriod(period).slice(0, -" de 2013".length));
}

/** "de enero de 2020 a junio de 2020"; quarters take the article: "del primer
    trimestre de 2020 al segundo trimestre de 2020". */
export function formatRange(first: string, last: string): string {
  const [from, to] = first[5] === "Q" ? ["del", "al"] : ["de", "a"];
  return `${from} ${formatPeriod(first)} ${to} ${formatPeriod(last)}`;
}

/** "2026-12-02" -> "2 de diciembre de 2026" */
export function formatDay(day: string): string {
  return `${String(Number(day.slice(8)))} de ${formatPeriod(day)}`;
}

/** A sentence of the API, unchanged, whose figures do not get separated from
    their "%" at the end of a line. */
export function keepTogether(text: string): string {
  return text.replaceAll(" %", "\u00a0%");
}

export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Meaning of a flag; an unknown code is shown untranslated. */
export function describeFlag(flag: string): string {
  return FLAG_MEANINGS.get(flag) ?? flag;
}

/** Eurostat writes "p" and the INE writes the whole word (rule P4). */
export function isProvisional(flag: string | null): boolean {
  return flag === "p" || flag === "Provisional";
}
