import type { JSX } from "react";
import { crisisEpisodes } from "../api/indicator";
import type { MainSeries } from "../api/mainSeries";
import { isLatestProvisional } from "../format/mainSeries";

/** "2008, 2012 y 2020" */
function listOf(names: readonly string[]): string {
  return names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} y ${names.at(-1) ?? ""}`;
}

interface Props {
  /** The ones that have arrived. */
  readonly shown: readonly MainSeries[];
}

/** How to read the two charts. The years of the crises come from the API: until
    they arrive, or if they do not, the crises have none. */
export default function PairGuide({ shown }: Props): JSX.Element {
  const [first] = shown;
  const years = first
    ? ` de ${listOf(crisisEpisodes(first).map(({ label }) => label))}`
    : "";
  return (
    <section className="face-guide" aria-labelledby="face-guide-title">
      <h2 id="face-guide-title">Cómo se lee</h2>
      <p>
        Mismas fechas, escalas distintas. Por eso van uno encima del otro y no
        en el mismo gráfico: con dos escalas juntas, cualquier pareja puede
        parecer relacionada.
      </p>
      <p>
        Que dos indicadores se muevan a la vez no significa que uno cause el
        otro.
      </p>
      <p>
        Las franjas son las crisis{years}, y el punto naranja, el último dato.
      </p>
      {shown.some(({ calculated }) => calculated) && (
        <p>* Calculado por nosotros a partir de los datos de la fuente.</p>
      )}
      {shown.some(isLatestProvisional) && (
        <p>(p) Dato provisional: la fuente puede revisarlo.</p>
      )}
    </section>
  );
}
