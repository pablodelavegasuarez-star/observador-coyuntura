import type { JSX } from "react";
import type { Situation } from "../api/indicator";
import type { SituationMoment } from "../api/situation";
import { capitalise, formatShortPeriod } from "../format/format";

/** "a, b y c", inside a sentence. */
function listOf(names: readonly string[]): string {
  const lower = names.map(
    (name) => name.charAt(0).toLowerCase() + name.slice(1),
  );
  return lower.length < 2
    ? lower.join("")
    : `${lower.slice(0, -1).join(", ")} y ${lower.at(-1) ?? ""}`;
}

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
      <p>
        <strong>Bien o mal:</strong> comparamos cada indicador con toda su
        historia desde 2000. Está bien si es mejor que la mitad o más de los
        demás meses o trimestres. En el paro, los créditos dudosos y el bono,
        mejor es más bajo; en la inflación, más cerca del 2&nbsp;%. Del PIB, el
        consumo, la producción industrial y los bienes de equipo miramos su
        crecimiento anual.
      </p>
      <p>
        <strong>A mejor o a peor:</strong> cuánto ha cambiado esa posición en un
        año. Si cambia 5 puntos o menos sobre 100, está casi igual.
      </p>
      <p>
        No salen cuatro: {listOf(data.not_judged.map(({ name }) => name))}. No
        hemos encontrado estudios que aclaren, para España, cuándo son buena o
        mala señal.
      </p>
      <p>Describe cómo está la economía; no predice.</p>
      <p>
        Datos de Eurostat y del Banco de España. Las posiciones y los recuentos
        los calculamos nosotros.
      </p>
      <details>
        <summary>De qué fecha es cada dato</summary>
        <dl className="situation-periods">
          {moment.indicators.map(({ id, period }, index) => (
            <div key={id}>
              <dt>{data.indicators[index]?.name}</dt>
              <dd>{capitalise(formatShortPeriod(period))}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
