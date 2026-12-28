import { Fragment, type JSX } from "react";
import type { Indicator } from "../api/indicator";
import { NO_DATA, formatLevel } from "../format/format";

interface Props {
  readonly data: Indicator;
}

/** Place on the bar, from 0 to 100. Scaling a drawing is not calculating. */
function placeOnBar(value: number, minimum: number, maximum: number): number {
  return maximum === minimum
    ? 50
    : ((value - minimum) / (maximum - minimum)) * 100;
}

/** From the minimum to the maximum of the history, one line for each value:
    two of them can be almost in the same place. */
export default function HistoryBar({ data }: Props): JSX.Element {
  const { history_minimum: minimum, history_maximum: maximum, latest } = data;
  if (minimum === null || maximum === null) {
    return <p>Mínimo y máximo: {NO_DATA}.</p>;
  }
  const rows = [
    { name: "Hoy", value: latest.value, className: "mark today" },
    ...data.comparisons.map(({ label, point }) => ({
      name: `Antes de ${label}`,
      value: point.reference,
      className: "mark",
    })),
  ];
  return (
    <div className="history-bar">
      {rows.map(({ name, value, className }) => (
        <Fragment key={name}>
          <p className="row-name">
            {name}: <strong>{formatLevel(value, data)}</strong>
          </p>
          <div className="row-line" aria-hidden="true">
            {value !== null && (
              <span
                className={className}
                style={{
                  left: `${String(placeOnBar(value, minimum, maximum))}%`,
                }}
              />
            )}
          </div>
        </Fragment>
      ))}
      <p className="limits">
        <span>Mínimo: {formatLevel(minimum, data)}</span>
        <span>Máximo: {formatLevel(maximum, data)}</span>
      </p>
    </div>
  );
}
