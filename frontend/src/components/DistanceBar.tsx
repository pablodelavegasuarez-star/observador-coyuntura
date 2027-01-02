import type { JSX } from "react";
import { placeOf } from "../format/drawing";
import type { Indicator } from "../api/indicator";
import LevelText from "./LevelText";

/** The ends of the line. undefined: still loading. null: not available. */
export type Scale =
  | { readonly minimum: number | null; readonly maximum: number | null }
  | null
  | undefined;

interface Props {
  /** How its values are written. */
  readonly data: { readonly unit: string; readonly level_decimals: number };
  readonly basis: Indicator["comparison_basis"];
  readonly scale: Scale;
  /** "Hoy" or, with averages, "Últimos 12 meses". */
  readonly currentLabel: string;
  readonly current: number | null;
  /** Value of the other moment. */
  readonly reference: number | null;
}

/** The distance between today and another moment, on a line that goes from the
    minimum to the maximum. It is only a drawing: a screen reader hears the
    sentence of its row. */
export default function DistanceBar({
  data,
  basis,
  scale,
  currentLabel,
  current,
  reference,
}: Props): JSX.Element {
  if (scale === undefined) {
    // Only its place: the texts would move when the scale arrives.
    return <div className="distance without-scale" aria-hidden="true" />;
  }
  const { minimum, maximum } = scale ?? { minimum: null, maximum: null };
  // Never out of the line: the scale can come from an earlier answer.
  const place = (value: number | null): number | null =>
    value === null || minimum === null || maximum === null
      ? null
      : Math.min(1, Math.max(0, placeOf(value, minimum, maximum))) * 100;
  const today = place(current);
  const then = place(reference);

  // Moved back by its own share of the width, a label never gets out: at the
  // minimum it starts at the edge, and at the maximum it ends there.
  const label = (at: number | null): object => ({
    left: `${String(at ?? 0)}%`,
    transform: `translateX(-${String(at ?? 0)}%)`,
  });
  return (
    <div
      className={`distance ${scale === null ? "without-scale" : ""}`}
      aria-hidden="true"
    >
      <span
        className="distance-label distance-today-label"
        style={label(today)}
      >
        {currentLabel}{" "}
        <strong>
          <LevelText value={current} data={data} basis={basis} />
        </strong>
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
        Entonces{" "}
        <strong>
          <LevelText value={reference} data={data} basis={basis} />
        </strong>
      </span>
    </div>
  );
}
