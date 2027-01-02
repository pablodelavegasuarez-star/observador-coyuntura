import type { JSX } from "react";
import { firstYear, mainComparison, type Indicator } from "../api/indicator";
import type { Moments } from "../api/moments";
import {
  capitalise,
  currentLabel,
  formatCompared,
  formatPeriod,
  formatShortPeriod,
} from "../format/format";
import { ComparisonRow, ComparisonSentence } from "./ComparisonRow";
import LevelText from "./LevelText";
import DistanceBar, { type Scale } from "./DistanceBar";

const BEFORE = "justo antes de la crisis";
const WARNING =
  "La referencia de la crisis de 2012 ya estaba afectada por la crisis de 2008.";

interface Props {
  readonly data: Indicator;
  /** undefined: still loading. null: not available. Only an indicator that
      compares averages needs it, for its scale. */
  readonly moments: Moments | null | undefined;
}

function Key({ data }: { readonly data: Indicator }): JSX.Element {
  return data.comparison_basis === "point" ? (
    <p className="crisis-key">
      La barra es la distancia entre el dato de hoy (marca naranja) y el de
      justo antes de cada crisis (marca azul). Más a la derecha, un dato más
      alto.
    </p>
  ) : (
    <>
      <p className="crisis-key">
        Las ventas varían mucho de un mes a otro, así que comparamos medias de
        12 meses. La media tarda en notar los cambios: lo último está arriba, en
        «Frente a hace un año».
      </p>
      <p className="crisis-key">
        La barra es la distancia entre la media de los últimos 12 meses (marca
        naranja) y la de los 12 meses hasta justo antes de cada crisis (marca
        azul). Más a la derecha, una media más alta.
      </p>
    </>
  );
}

function ScaleNote({
  data,
  scale: { minimum, maximum },
}: {
  readonly data: Indicator;
  readonly scale: NonNullable<Scale>;
}): JSX.Element {
  const basis = data.comparison_basis;
  const isPoint = basis === "point";
  return (
    <>
      Las tres líneas usan la misma escala:{" "}
      {isPoint ? "del mínimo" : "de la media más baja"} desde {firstYear(data)}{" "}
      <span className="unbroken">
        (<LevelText value={minimum} data={data} basis={basis} />)
      </span>{" "}
      {isPoint ? "al máximo" : "a la más alta"}{" "}
      <span className="unbroken">
        (<LevelText value={maximum} data={data} basis={basis} />)
      </span>
      .
    </>
  );
}

/** One row for each crisis, all of them with the same scale. */
export default function CrisisComparisons({
  data,
  moments,
}: Props): JSX.Element {
  const measure = { basis: data.comparison_basis, frequency: data.frequency };
  const today = currentLabel(measure);
  const history = {
    minimum: data.history_minimum,
    maximum: data.history_maximum,
  };
  const scale: Scale = measure.basis === "point" ? history : moments;
  return (
    <section aria-labelledby="crisis-title">
      <h2 id="crisis-title">Hoy frente a las crisis</h2>
      <Key data={data} />
      <ul className="crisis-rows">
        {data.comparisons.map((comparison) => {
          const { label, point_reference_period: period } = comparison;
          const result = mainComparison(data, comparison);
          return (
            <li key={label}>
              <ComparisonSentence
                data={data}
                basis={measure.basis}
                title={`Crisis de ${label}, ${formatCompared(formatPeriod(period), measure)}`}
                currentLabel={today}
                result={result}
                than={`que ${BEFORE}`}
              />
              <ComparisonRow
                data={data}
                name={`Crisis de ${label}`}
                detail={capitalise(
                  formatCompared(formatShortPeriod(period), measure),
                )}
                result={result}
                against={`${result.difference === 0 ? "que" : "frente a"} ${BEFORE}`}
              >
                <DistanceBar
                  data={data}
                  basis={measure.basis}
                  scale={scale}
                  currentLabel={today}
                  current={result.current}
                  reference={result.reference}
                />
              </ComparisonRow>
            </li>
          );
        })}
      </ul>
      {scale ? (
        <p className="note">
          <ScaleNote data={data} scale={scale} /> {WARNING}
        </p>
      ) : (
        <div className="scale-place note">
          {/* As long as the one that is coming: nothing moves later. */}
          <p className="is-waiting" aria-hidden="true">
            <ScaleNote data={data} scale={history} /> {WARNING}
          </p>
          <p>
            {scale === null &&
              "Falta la escala de las barras: no está disponible en este momento. "}
            {WARNING}
          </p>
        </div>
      )}
    </section>
  );
}
