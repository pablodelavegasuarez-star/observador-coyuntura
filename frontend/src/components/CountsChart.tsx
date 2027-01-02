import type { CSSProperties, JSX } from "react";
import type { Situation } from "../api/indicator";
import { HEIGHT, WIDTH, linesOf, placeOf } from "../format/drawing";
import { countText } from "../format/situationTexts";

/** Years with their name under the chart, far enough from "Hoy". */
const YEARS = ["2005", "2010", "2015", "2020"];
const LEVELS = [0, 5, 10];

function percent(part: number): string {
  return `${String(part * 100)}%`;
}

/** Two lines with the counts of the API, quarter by quarter, and today at the
    end. A screen reader hears the two counts of today; the rest is a drawing. */
export default function CountsChart({
  data,
}: {
  readonly data: Situation;
}): JSX.Element {
  // In 2000 there is no year before to compare with.
  const first = data.quarters.findIndex(({ counts }) => counts.with_trend > 0);
  if (first === -1) {
    return <p>Sin dato</p>;
  }
  const quarters = data.quarters.slice(first);
  const { counts: now } = data.today;
  const counts = [...quarters.map((item) => item.counts), now];
  const last = counts.length - 1;
  const total = data.indicators.length;

  const across = (period: string): number =>
    placeOf(
      quarters.findIndex((item) => item.period === period),
      0,
      last,
    );
  const line = (field: "better" | "worse"): string =>
    linesOf(
      counts.map((item) => (item.with_trend > 0 ? item[field] : null)),
      0,
      total,
    );
  const ends = [
    {
      field: "worse",
      tone: "bad",
      text: countText(now.worse, "empeora", "empeoran"),
      isAbove: now.worse >= now.better,
    },
    {
      field: "better",
      tone: "good",
      text: countText(now.better, "mejora", "mejoran"),
      isAbove: now.worse < now.better,
    },
  ] as const;

  return (
    <div className="counts">
      <div className="counts-plot" aria-hidden="true">
        {LEVELS.filter((level) => level <= total).map((level) => (
          <span
            key={level}
            className="counts-level"
            style={{ bottom: percent(placeOf(level, 0, total)) }}
          >
            {level}
          </span>
        ))}
        {data.episodes.map(({ label, first_quarter, last_quarter }) => {
          const from = across(first_quarter);
          const to = across(last_quarter);
          // Each point is the middle of its quarter: the band has them whole.
          const half = 0.5 / last;
          // A crisis outside of the quarters that are drawn has no band.
          return from < 0 || to < 0 ? null : (
            <span
              key={label}
              className="counts-crisis"
              style={{
                left: percent(from - half),
                width: percent(to - from + 2 * half),
              }}
            >
              <span>{label}</span>
            </span>
          );
        })}
        <svg
          viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
          preserveAspectRatio="none"
        >
          {ends.map(({ field, tone }) => (
            <path
              key={field}
              className={tone}
              vectorEffect="non-scaling-stroke"
              d={line(field)}
            />
          ))}
        </svg>
        {now.with_trend > 0 &&
          ends.map(({ field, tone }) => (
            <span
              key={field}
              className={`counts-dot ${tone}`}
              style={{ bottom: percent(placeOf(now[field], 0, total)) }}
            />
          ))}
        {YEARS.map((year) => {
          const at = across(`${year}-Q1`);
          return at < 0 ? null : (
            <span
              key={year}
              className="counts-year"
              style={{ left: percent(at) }}
            >
              {year}
            </span>
          );
        })}
        <span className="counts-year" style={{ left: "100%" }}>
          Hoy
        </span>
      </div>
      {now.with_trend > 0 && (
        <p className="counts-ends">
          <span className="visually-hidden">Hoy, </span>
          {ends.map(({ field, tone, text, isAbove }) => (
            <span
              key={field}
              className={`${tone} ${isAbove ? "is-above" : "is-below"}`}
              style={
                {
                  "--at": placeOf(now[field], 0, total),
                  // Half of what separates them in the chart.
                  "--half": Math.abs(now.worse - now.better) / total / 2,
                } as CSSProperties
              }
            >
              {text}
              {field === "worse" && <span className="visually-hidden">, </span>}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
