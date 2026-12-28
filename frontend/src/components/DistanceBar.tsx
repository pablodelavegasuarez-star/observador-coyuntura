import type { JSX } from "react";
import type { Indicator } from "../api/indicator";
import { placeOf } from "../format/drawing";
import { formatLevel } from "../format/format";

interface Props {
  readonly data: Indicator;
  /** Value of just before the crisis. */
  readonly reference: number | null;
}

/** The distance between today and just before a crisis, on a line that goes
    from the minimum to the maximum of the history. It is only a drawing: a
    screen reader hears the sentence of its row. */
export default function DistanceBar({ data, reference }: Props): JSX.Element {
  const { history_minimum: minimum, history_maximum: maximum, latest } = data;
  const place = (value: number | null): number | null =>
    value === null || minimum === null || maximum === null
      ? null
      : placeOf(value, minimum, maximum) * 100;
  const today = place(latest.value);
  const then = place(reference);

  // Moved back by its own share of the width, a label never gets out: at the
  // minimum it starts at the edge, and at the maximum it ends there.
  const label = (at: number | null): object => ({
    left: `${String(at ?? 0)}%`,
    transform: `translateX(-${String(at ?? 0)}%)`,
  });
  return (
    <div className="distance" aria-hidden="true">
      <span
        className="distance-label distance-today-label"
        style={label(today)}
      >
        Hoy <strong>{formatLevel(latest.value, data)}</strong>
      </span>
      {today !== null && then !== null && (
        <span
          className={`distance-gap ${then < today ? "from-then" : "from-today"}`}
          style={{
            left: `${String(Math.min(today, then))}%`,
            width: `${String(Math.abs(today - then))}%`,
          }}
        />
      )}
      {then !== null && (
        <span className="distance-then" style={{ left: `${String(then)}%` }} />
      )}
      {today !== null && (
        <span
          className="distance-today"
          style={{ left: `${String(today)}%` }}
        />
      )}
      <span className="distance-label distance-then-label" style={label(then)}>
        Entonces <strong>{formatLevel(reference, data)}</strong>
      </span>
    </div>
  );
}
