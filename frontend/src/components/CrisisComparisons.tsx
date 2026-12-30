import type { JSX } from "react";
import { firstYear, type Indicator } from "../api/indicator";
import {
  capitalise,
  currentLabel,
  formatLevel,
  formatPeriod,
  formatShortPeriod,
} from "../format/format";
import { ComparisonRow, ComparisonSentence } from "./ComparisonRow";
import DistanceBar from "./DistanceBar";

interface Props {
  readonly data: Indicator;
}

/** One row for each crisis, all of them with the same scale. */
export default function CrisisComparisons({ data }: Props): JSX.Element {
  const today = currentLabel({ basis: "point", frequency: data.frequency });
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
          const before = "justo antes de la crisis";
          return (
            <li key={label}>
              <ComparisonSentence
                data={data}
                title={`Crisis de ${label}, ${formatPeriod(period)}`}
                currentLabel={today}
                result={point}
                than={`que ${before}`}
              />
              <ComparisonRow
                data={data}
                name={`Crisis de ${label}`}
                detail={capitalise(formatShortPeriod(period))}
                result={point}
                against={`${point.difference === 0 ? "que" : "frente a"} ${before}`}
              >
                <DistanceBar
                  data={data}
                  scale={{
                    minimum: data.history_minimum,
                    maximum: data.history_maximum,
                  }}
                  currentLabel={today}
                  current={point.current}
                  reference={point.reference}
                />
              </ComparisonRow>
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
