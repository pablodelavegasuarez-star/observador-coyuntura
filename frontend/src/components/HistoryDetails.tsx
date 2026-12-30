import type { JSX } from "react";
import {
  crisisEpisodes,
  type Indicator,
  type Observation,
} from "../api/indicator";
import {
  NO_DATA,
  PERIOD_WORDS,
  capitalise,
  describeFlag,
  formatLevel,
  formatPeriod,
  formatRange,
} from "../format/format";

interface Range {
  readonly first: number;
  readonly last: number;
}

/** Periods without data and flagged ones, grouped by meaning. Neighbours are
    joined: industrial production has more than 300 provisional months. */
function groupNotes(series: readonly Observation[]): Map<string, Range[]> {
  const notes = new Map<string, Range[]>();
  const add = (note: string, index: number): void => {
    const ranges = notes.get(note) ?? [];
    const previous = ranges.at(-1);
    notes.set(
      note,
      previous?.last === index - 1
        ? [...ranges.slice(0, -1), { first: previous.first, last: index }]
        : [...ranges, { first: index, last: index }],
    );
  };
  series.forEach(({ value, flag }, index) => {
    if (value === null) {
      add(capitalise(NO_DATA), index);
    }
    if (flag !== null) {
      add(describeFlag(flag), index);
    }
  });
  return notes;
}

interface Props {
  readonly data: Indicator;
}

/** What the chart shows, in words and in a table. Folded in one line. */
export default function HistoryDetails({ data }: Props): JSX.Element {
  const series: readonly Observation[] = data.series;
  const notes = groupNotes(series);
  const periodAt = (index: number): string => series[index]?.period ?? "";
  return (
    <>
      <details>
        <summary>Ver los datos del gráfico</summary>
        <h3>Crisis señaladas</h3>
        <ul>
          {crisisEpisodes(data).map(({ label, first, last }) => (
            <li key={label}>
              <strong className="name">{label}</strong>:{" "}
              {formatRange(first, last)}
            </li>
          ))}
        </ul>
        {notes.size > 0 && (
          <>
            <h3>Avisos sobre los datos</h3>
            <ul>
              {[...notes].map(([note, ranges]) => (
                <li key={note}>
                  {note}:{" "}
                  {ranges
                    .map(({ first, last }) =>
                      first === last
                        ? formatPeriod(periodAt(first))
                        : formatRange(periodAt(first), periodAt(last)),
                    )
                    .join(", ")}
                </li>
              ))}
            </ul>
          </>
        )}
        <details>
          <summary>Ver todos los datos en una tabla</summary>
          <table>
            <caption>
              {data.name}. {data.unit}
            </caption>
            <thead>
              <tr>
                <th scope="col">
                  {capitalise(PERIOD_WORDS[data.frequency].one)}
                </th>
                <th scope="col">Valor</th>
                <th scope="col">Aviso</th>
              </tr>
            </thead>
            <tbody>
              {series.map(({ period, value, flag }) => (
                <tr key={period}>
                  <th scope="row">{formatPeriod(period)}</th>
                  <td>{formatLevel(value, data)}</td>
                  <td>{flag === null ? "" : describeFlag(flag)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </details>
    </>
  );
}
