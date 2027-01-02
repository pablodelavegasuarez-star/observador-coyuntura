import type { JSX } from "react";
import type { Situation } from "../api/indicator";
import type { SituationMoment } from "../api/situation";
import { GoodOrBadGuide, NotJudgedGuide, PeriodsGuide } from "./GuideParts";

/** How to read the page. */
export default function SituationGuide({
  data,
  moment,
}: {
  readonly data: Situation;
  readonly moment: SituationMoment;
}): JSX.Element {
  return (
    <section className="situation-guide" aria-labelledby="guide-title">
      <h2 id="guide-title">Cómo se lee</h2>
      <GoodOrBadGuide />
      <p>
        <strong>A mejor o a peor:</strong> cuánto ha cambiado esa posición en un
        año. Si cambia 5 puntos o menos sobre 100, está casi igual.
      </p>
      <NotJudgedGuide data={data} />
      <p>Describe cómo está la economía; no predice.</p>
      <p>
        Datos de Eurostat y del Banco de España. Las posiciones y los recuentos
        los calculamos nosotros.
      </p>
      <PeriodsGuide data={data} standings={moment.indicators} />
    </section>
  );
}
