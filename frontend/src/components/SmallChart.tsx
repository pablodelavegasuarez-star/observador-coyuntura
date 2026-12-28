import type { JSX } from "react";
import { crisisEpisodes, type Indicator } from "../api/indicator";
import { HEIGHT, WIDTH, linesOf, placeOf } from "../format/drawing";

interface Props {
  readonly data: Indicator;
}

/** The level since 2000, in the cards. An own drawing: fifteen charts of the
    library take four times longer. A screen reader skips it, because the card
    says its figure and the page of the indicator has all the data. */
export default function SmallChart({ data }: Props): JSX.Element | null {
  const { history_minimum: minimum, history_maximum: maximum, latest } = data;
  if (minimum === null || maximum === null) {
    return null;
  }
  const periods = data.series.map(({ period }) => period);
  const last = periods.length - 1;
  return (
    <div className="small-chart" aria-hidden="true">
      <svg
        viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
        preserveAspectRatio="none"
      >
        {crisisEpisodes(data).map(({ label, first, last: end }) => {
          const from = placeOf(periods.indexOf(first), 0, last) * WIDTH;
          const to = placeOf(periods.indexOf(end), 0, last) * WIDTH;
          return (
            <rect
              key={label}
              className="small-chart-crisis"
              x={from}
              width={to - from}
              height={HEIGHT}
            />
          );
        })}
        <path
          className="small-chart-line"
          vectorEffect="non-scaling-stroke"
          d={linesOf(
            data.series.map(({ value }) => value),
            minimum,
            maximum,
          )}
        />
      </svg>
      {/* Outside the drawing, which would stretch it. */}
      {latest.value !== null && (
        <span
          className="today-dot"
          style={{
            top: `${String((1 - placeOf(latest.value, minimum, maximum)) * 100)}%`,
          }}
        />
      )}
    </div>
  );
}
