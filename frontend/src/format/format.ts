// Spanish formatting only: nothing here calculates or rounds. The API sends
// numbers already rounded to one decimal, and the contract check enforces it.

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

// Eurostat codes, from the table in docs/api/contrato-tasa-de-paro.md.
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

export const NO_DATA = "Sin dato";

const plain = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const signed = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

function withMinusSign(text: string): string {
  return text.replace("-", "−");
}

/** 10 -> "10,0" */
export function formatNumber(value: number): string {
  return withMinusSign(plain.format(value));
}

/** 0.3 -> "+0,3"; -0.3 -> "−0,3"; 0 -> "0,0" */
export function formatChange(value: number): string {
  return withMinusSign(signed.format(value));
}

/** "2026-10" -> "octubre de 2026" */
export function formatMonth(period: string): string {
  const name = MONTH_NAMES[Number(period.slice(5, 7)) - 1] ?? "";
  return `${name} de ${period.slice(0, 4)}`;
}

/** "2026-12-02" -> "2 de diciembre de 2026" */
export function formatDay(day: string): string {
  return `${String(Number(day.slice(8)))} de ${formatMonth(day)}`;
}

/** Meaning of a Eurostat flag; an unknown code is shown untranslated. */
export function describeFlag(flag: string): string {
  return FLAG_MEANINGS.get(flag) ?? flag;
}
