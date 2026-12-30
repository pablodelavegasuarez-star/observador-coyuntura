import type { JSX } from "react";
import { firstYear, type Indicator } from "../api/indicator";
import {
  NO_DATA,
  capitalise,
  formatDifference,
  formatLevel,
  formatPeriod,
  formatShortPeriod,
} from "../format/format";
import DifferenceText from "./DifferenceText";
import DistanceBar from "./DistanceBar";
import { CalculatedMark } from "./Marks";

interface Props {
  readonly data: Indicator;
}

type Comparison = Indicator["comparisons"][number];

/** What a screen reader hears of a row, in one go: the crisis, the two values
    and the difference, with words instead of a sign (rule P15). */
function Sentence({
  data,
  comparison: { label, point, point_reference_period: period },
}: {
  readonly data: Indicator;
  readonly comparison: Comparison;
}): JSX.Element {
  return (
    <p className="visually-hidden">
      Crisis de {label}, {formatPeriod(period)}. Hoy,{" "}
      {formatLevel(data.latest.value, data)}. Entonces,{" "}
      {formatLevel(point.reference, data)}.{" "}
      {point.difference === null ? (
        `Diferencia: ${NO_DATA}.`
      ) : (
        <>
          {capitalise(
            formatDifference(point, point.difference, data.change_decimals),
          )}
          <CalculatedMark /> que justo antes de la crisis.
        </>
      )}
    </p>
  );
}

/** One row for each crisis, all of them with the same scale. */
export default function CrisisComparisons({ data }: Props): JSX.Element {
  return (
    <section aria-labelledby="crisis-title">
      <h2 id="crisis-title">Hoy frente a las crisis</h2>
      <p className="crisis-key">
        La barra es la distancia entre el dato de hoy (marca naranja) y el de
        justo antes de cada crisis (marca azul). Más a la derecha, un dato más
        alto.
      </p>
      <ul className="crisis-rows">
        {data.comparisons.map((comparison) => {
          const { label, point, point_reference_period: period } = comparison;
          return (
            <li key={label}>
              <Sentence data={data} comparison={comparison} />
              <div className="crisis-row" aria-hidden="true">
                <p className="crisis-name">
                  <strong className="name">Crisis de {label}</strong>{" "}
                  <span>{capitalise(formatShortPeriod(period))}</span>
                </p>
                <DistanceBar data={data} reference={point.reference} />
                <p className="crisis-difference">
                  <strong>
                    <DifferenceText
                      result={point}
                      decimals={data.change_decimals}
                    />
                  </strong>
                  {point.difference !== null && (
                    <span>
                      {point.difference === 0 ? "que" : "frente a"} justo antes
                      de la crisis
                    </span>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="note">
        Las tres líneas usan la misma escala: del mínimo desde {firstYear(data)}{" "}
        <span className="unbroken">
          ({formatLevel(data.history_minimum, data)})
        </span>{" "}
        al máximo{" "}
        <span className="unbroken">
          ({formatLevel(data.history_maximum, data)})
        </span>
        . La referencia de la crisis de 2012 ya estaba afectada por la crisis de
        2008.
      </p>
    </section>
  );
}
