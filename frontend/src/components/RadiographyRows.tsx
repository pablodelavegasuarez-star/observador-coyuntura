import type { JSX } from "react";
import type { Situation } from "../api/indicator";
import { NameLink } from "./SituationNames";

const YEARS = ["2000", "2005", "2010", "2015", "2020", "2025"];

/** The colours are in the style sheet; without a grade, that of the page. */
function gradeClass(grade: number | null): string {
  return grade === null ? "no-grade" : `grade-${String(grade)}`;
}

/** One rectangle per quarter, in units of a quarter. Each one goes on under the
    next ones up to the end, so that no thin line of the background is seen
    between two of them when a quarter is not a whole number of pixels. */
function Strip({
  grades,
}: {
  readonly grades: readonly (number | null)[];
}): JSX.Element {
  return (
    <svg
      className="grade-strip"
      viewBox={`0 0 ${String(grades.length)} 1`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {grades.map((grade, index) => (
        <rect
          key={index}
          className={gradeClass(grade)}
          x={index}
          width={grades.length - index}
          height={1}
        />
      ))}
    </svg>
  );
}

/** The legend, the crises, a row per indicator and the years. Scaling a drawing
    is not calculating (rule P1). */
export default function RadiographyRows({
  data,
}: {
  readonly data: Situation;
}): JSX.Element {
  const { quarters } = data;
  const placeOf = (period: string): number =>
    quarters.findIndex((item) => item.period === period);
  const percent = (count: number): string =>
    `${String((count / quarters.length) * 100)}%`;
  return (
    <>
      <ul className="grade-legend" aria-label="Colores">
        {data.grades.map(({ grade, text }) => (
          <li key={grade}>
            <span className={`grade-box ${gradeClass(grade)}`} />
            {text}
          </li>
        ))}
      </ul>
      <p className="note rows-note">Junto al nombre, cómo está hoy.</p>
      <div className="rows-line rows-crises" aria-hidden="true">
        <div className="rows-scale">
          {data.episodes.map(({ label, first_quarter, last_quarter }) => {
            const from = placeOf(first_quarter);
            const to = placeOf(last_quarter);
            // A crisis outside of the quarters that are drawn has no line.
            return from < 0 || to < 0 ? null : (
              <span
                key={label}
                className="rows-crisis"
                style={{ left: percent(from), width: percent(to - from + 1) }}
              >
                <span className="name">{label}</span>
              </span>
            );
          })}
        </div>
        <span className="rows-today">Hoy</span>
      </div>
      <ul aria-label="Indicadores">
        {data.today.indicators.map(({ id, grade, grade_text: text }, row) => (
          <li key={id} className="rows-line rows-indicator">
            <span className="name">
              <NameLink id={id} names={data.indicators} />
            </span>
            <span className="rows-state">
              <span className="visually-hidden">: hoy, </span>
              {grade !== null && (
                <span className={`grade-box ${gradeClass(grade)}`} />
              )}
              <span className="rows-state-text">
                {(text ?? "Sin dato").toLowerCase()}
              </span>
            </span>
            <div className="rows-scale" aria-hidden="true">
              {quarters.length === 0 ? (
                "Sin dato"
              ) : (
                <Strip
                  grades={quarters.map(
                    ({ indicators }) => indicators[row]?.grade ?? null,
                  )}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="rows-line rows-years" aria-hidden="true">
        <div className="rows-scale">
          {YEARS.map((year) => {
            const at = placeOf(`${year}-Q1`);
            return at < 0 ? null : (
              <span key={year} style={{ left: percent(at) }}>
                {year}
              </span>
            );
          })}
        </div>
      </div>
    </>
  );
}
