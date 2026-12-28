import type { JSX } from "react";
import type { Indicator } from "../api/indicator";
import { PERIOD_WORDS, formatLevel } from "../format/format";
import DifferenceText from "./DifferenceText";

/** Place on the line, from 0 to 100. Scaling a drawing is not calculating. */
function placeOnLine(value: number, minimum: number, maximum: number): number {
  return maximum === minimum
    ? 50
    : ((value - minimum) / (maximum - minimum)) * 100;
}

interface LineProps {
  readonly name: string;
  readonly value: number | null;
  readonly className: string;
  readonly data: Indicator;
}

/** A value and its place between the minimum and the maximum of the history.
    One line for each: two of them can be almost in the same place. */
function HistoryLine({ name, value, className, data }: LineProps): JSX.Element {
  const { history_minimum: minimum, history_maximum: maximum } = data;
  return (
    <>
      <p className="row-name">
        {name}: <strong>{formatLevel(value, data)}</strong>
      </p>
      <div className="row-line" aria-hidden="true">
        {value !== null && minimum !== null && maximum !== null && (
          <span
            className={className}
            style={{ left: `${String(placeOnLine(value, minimum, maximum))}%` }}
          />
        )}
      </div>
    </>
  );
}

interface Props {
  readonly data: Indicator;
}

/** Each crisis is one item of the list, so that a screen reader reads its
    value and its comparison together. */
export default function CrisisComparisons({ data }: Props): JSX.Element {
  const { many, inAYear } = PERIOD_WORDS[data.frequency];
  const { change_decimals: decimals, latest } = data;
  return (
    <section aria-labelledby="crisis-title">
      <h2 id="crisis-title">Hoy frente a las crisis</h2>
      <ul className="history-lines">
        <li>
          <HistoryLine
            name="Hoy"
            value={latest.value}
            className="mark today"
            data={data}
          />
        </li>
        {data.comparisons.map(({ label, point, average }) => (
          <li key={label}>
            <HistoryLine
              name={`Antes de ${label}`}
              value={point.reference}
              className="mark"
              data={data}
            />
            <div className="row-comparison">
              <p>
                {point.difference === null ? "Hoy: " : "Hoy, "}
                <strong>
                  <DifferenceText result={point} decimals={decimals} />
                </strong>
              </p>
              <p className="note">
                Con la media de {inAYear} {many}:{" "}
                <DifferenceText result={average} decimals={decimals} />
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="limits">
        <span>Mínimo: {formatLevel(data.history_minimum, data)}</span>
        <span>Máximo: {formatLevel(data.history_maximum, data)}</span>
      </p>
      <p className="note">
        La referencia de 2011 ya estaba afectada por la crisis de 2008.
      </p>
    </section>
  );
}
