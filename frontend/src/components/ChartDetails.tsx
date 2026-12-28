import type { JSX } from "react";
import type { MonthlyValue, UnemploymentRate } from "../api/unemploymentRate";
import {
  NO_DATA,
  describeFlag,
  formatMonth,
  formatNumber,
} from "../format/format";

/** Months without data, and flagged months grouped by the flag's meaning. */
function groupNotes(series: readonly MonthlyValue[]): Map<string, string[]> {
  const notes = new Map<string, string[]>();
  const add = (note: string, period: string): void => {
    notes.set(note, [...(notes.get(note) ?? []), formatMonth(period)]);
  };
  for (const { period, value, flag } of series) {
    if (value === null) {
      add(NO_DATA, period);
    }
    if (flag !== null) {
      add(describeFlag(flag), period);
    }
  }
  return notes;
}

interface Props {
  readonly data: UnemploymentRate;
}

/** What the chart shows, in words and in a table. */
export default function ChartDetails({ data }: Props): JSX.Element {
  const { series, episodes } = data;
  const notes = groupNotes(series);
  return (
    <section>
      <h2>Crisis señaladas</h2>
      <ul>
        {episodes.map(({ label, first_month, last_month }) => (
          <li key={label}>
            <strong>{label}</strong>: de {formatMonth(first_month)} a{" "}
            {formatMonth(last_month)}
          </li>
        ))}
      </ul>
      {notes.size > 0 && (
        <>
          <h2>Avisos sobre los datos</h2>
          <ul>
            {[...notes].map(([note, months]) => (
              <li key={note}>
                <strong>{note}</strong>: {months.join(", ")}
              </li>
            ))}
          </ul>
        </>
      )}
      <details>
        <summary>Ver todos los datos en una tabla</summary>
        <table>
          <caption>
            {data.name}, {data.unit}
          </caption>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col">Valor</th>
              <th scope="col">Aviso</th>
            </tr>
          </thead>
          <tbody>
            {series.map(({ period, value, flag }) => (
              <tr key={period}>
                <th scope="row">{formatMonth(period)}</th>
                <td>{value === null ? NO_DATA : formatNumber(value)}</td>
                <td>{flag === null ? "" : describeFlag(flag)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
