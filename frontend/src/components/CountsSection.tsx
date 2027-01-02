import type { JSX } from "react";
import type { Situation } from "../api/indicator";
import { isTextOf2007True } from "../format/situationTexts";
import CountsChart from "./CountsChart";

interface Props {
  /** undefined: still loading. */
  readonly data: Situation | undefined;
  readonly hasMap: boolean;
}

/** How many get better and how many get worse, since there is a year before to
    compare with. It does not change with the moment. */
export default function CountsSection({ data, hasMap }: Props): JSX.Element {
  return (
    <section aria-labelledby="counts-title">
      <h2 id="counts-title">Cuántos mejoran y cuántos empeoran</h2>
      <div className="counts-chart">{data && <CountsChart data={data} />}</div>
      {data && (
        <p className="counts-text">
          De los {data.indicators.length}, con la misma regla que{" "}
          {hasMap ? "el mapa" : "arriba"}.
          {/* Exception to rule P12: see section 10 of the specification. */}
          {isTextOf2007True(data) &&
            " A finales de 2007 no mejoraba ninguno y 10 empeoraban; la crisis empezó tres trimestres después. Antes de la de 2020 no hubo una señal clara."}
        </p>
      )}
    </section>
  );
}
