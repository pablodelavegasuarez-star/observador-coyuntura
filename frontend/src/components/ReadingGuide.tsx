import type { JSX } from "react";
import { shortChange, type Indicator } from "../api/indicator";
import { describeFlag, isProvisional } from "../format/format";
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
  const hasProvisional = [
    flag,
    shortChange(data)?.flag ?? null,
    data.yearly_change?.flag ?? null,
  ].some(isProvisional);
  const notice = NOTICES[data.id];
  return (
    <section aria-labelledby="reading-title">
      <h2 id="reading-title">Cómo leer este dato</h2>
      <p>{data.what_it_measures}.</p>
      {data.technical_name !== null && (
        <p>Nombre técnico: {data.technical_name}.</p>
      )}
      <p>
        {data.adjustment}: {ADJUSTMENTS[data.adjustment]}
      </p>
      {notice !== undefined && <p>{notice}</p>}
      {flag !== null && !isProvisional(flag) && (
        <p>Marca de la fuente en el último dato: {describeFlag(flag)}.</p>
      )}
      <p className="note">
        * Calculado por nosotros a partir de los datos de la fuente.
      </p>
      {hasProvisional && (
        <p className="note">(p) Dato provisional: la fuente puede revisarlo.</p>
      )}
    </section>
  );
}
