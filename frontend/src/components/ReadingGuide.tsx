import type { JSX } from "react";
import type { Indicator } from "../api/indicator";
import { capitalise, describeFlag, isProvisional } from "../format/format";
import { NOTICES } from "../notices";

const WITHOUT_SEASONS =
  "sin los altibajos que se repiten cada año, como los del verano o la Navidad";
const ADJUSTMENTS: Record<Indicator["adjustment"], string> = {
  Desestacionalizada: `${WITHOUT_SEASONS}.`,
  "Desestacionalizada y corregida de calendario": `${WITHOUT_SEASONS}, y sin el efecto de que unos periodos tengan más días laborables que otros.`,
  "Sin ajustar":
    "la fuente no descuenta los altibajos que puedan repetirse cada año.",
};

interface Props {
  readonly data: Indicator;
}

export default function ReadingGuide({ data }: Props): JSX.Element {
  const { flag } = data.latest;
  const notice = NOTICES[data.id];
  return (
    <section aria-labelledby="reading-title">
      <h2 id="reading-title">Cómo leer este dato</h2>
      <div className="guide">
        <div>
          <h3>Qué mide</h3>
          <p className="explanation">{data.what_it_measures}.</p>
          {data.technical_name !== null && (
            <p>Nombre técnico: {data.technical_name}.</p>
          )}
        </div>
        <div>
          <h3>{data.adjustment}</h3>
          <p>{capitalise(ADJUSTMENTS[data.adjustment])}</p>
        </div>
        {notice !== undefined && (
          <div>
            <h3>{notice.title}</h3>
            <p>{notice.text}</p>
          </div>
        )}
        {flag !== null && !isProvisional(flag) && (
          <div>
            <h3>Marca de la fuente en el último dato</h3>
            <p>{describeFlag(flag)}.</p>
          </div>
        )}
      </div>
    </section>
  );
}
