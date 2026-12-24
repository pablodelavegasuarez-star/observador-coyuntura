import { Suspense, lazy, type JSX } from "react";
import type { MonthlyValue, UnemploymentRate } from "../api/unemploymentRate";
import {
  NO_DATA,
  describeFlag,
  formatMonth,
  formatNumber,
} from "../format/format";
import ErrorBoundary from "./ErrorBoundary";

// Recharts weighs more than the rest of the site, so it travels in its own
// file and the card does not wait for it.
const UnemploymentChart = lazy(() => import("./UnemploymentChart"));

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

export default function ChartSection({ data }: Props): JSX.Element {
  const { series, episodes } = data;
  const notes = groupNotes(series);
  return (
    <section className="card" aria-labelledby="chart-title">
      <h2 id="chart-title">Evolución desde 2000</h2>
      <p>{data.unit}. Las franjas señalan las crisis.</p>
      <div className="chart">
        <ErrorBoundary fallback={<p role="status">Gráfico no disponible.</p>}>
          <Suspense fallback={<p role="status">Cargando el gráfico…</p>}>
            <UnemploymentChart series={series} episodes={episodes} />
          </Suspense>
        </ErrorBoundary>
      </div>
      <h3>Crisis señaladas</h3>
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
          <h3>Avisos sobre los datos</h3>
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
