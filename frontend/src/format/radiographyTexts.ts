// The fixed texts of the header of Radiografía: an exception to rule P12
// (section 12.1 of docs/diseno/especificacion-pantallas.md).
import type { Situation } from "../api/indicator";
import type { Counts } from "../api/situation";

const ROWS =
  "Cada fila es un indicador y cada franja, un trimestre desde 2000.";
const YEARS_TEXT =
  "En 2009, 2011 y 2012 hubo trimestres sin un solo indicador en su mitad buena.";
const YEARS = ["2009", "2011", "2012"];

/** Whether the history still says what the text about those years tells: all of
    them, and no other one, have a quarter with none of the 11 doing well. */
function isTextOfYearsTrue({ quarters }: Situation): boolean {
  const years = new Set(
    quarters
      .filter(({ counts }) => counts.good === 0 && counts.with_position === 11)
      .map(({ period }) => period.slice(0, 4)),
  );
  return years.size === YEARS.length && YEARS.every((year) => years.has(year));
}

function todayText(
  { good, with_position: total }: Counts,
  followsYears: boolean,
): string {
  if (total === 0) {
    return "Sin dato.";
  }
  const part = `${String(good)} de ${String(total)}`;
  if (followsYears) {
    return good === 0
      ? "Hoy no hay ninguno."
      : `Hoy ${good === 1 ? "es" : "son"} ${part}.`;
  }
  return good === 0
    ? `Hoy, ninguno de los ${String(total)} está en la mitad buena de su historia.`
    : `Hoy, ${part} ${good === 1 ? "está" : "están"} en la mitad buena de su historia.`;
}

export function radiographySummary(data: Situation): string {
  const hasYears = isTextOfYearsTrue(data);
  return [
    ROWS,
    ...(hasYears ? [YEARS_TEXT] : []),
    todayText(data.today.counts, hasYears),
  ].join(" ");
}

/** It keeps the place of the others while the data arrive. */
export const LONGEST_RADIOGRAPHY_SUMMARY = `${ROWS} ${YEARS_TEXT} Hoy no hay ninguno.`;
