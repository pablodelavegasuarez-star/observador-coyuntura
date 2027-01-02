// What "Dónde estamos" and Radiografía say the same way in "Cómo se lee".
import type { JSX } from "react";
import type { Situation } from "../api/indicator";
import type { Standing } from "../api/situation";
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

export function GoodOrBadGuide(): JSX.Element {
  return (
    <p>
      <strong>Bien o mal:</strong> comparamos cada indicador con toda su
      historia desde 2000. Está bien si es mejor que la mitad o más de los demás
      meses o trimestres. En el paro, los créditos dudosos y el bono, mejor es
      más bajo; en la inflación, más cerca del 2&nbsp;%. Del PIB, el consumo, la
      producción industrial y los bienes de equipo miramos su crecimiento anual.
    </p>
  );
}

export function NotJudgedGuide({
  data,
}: {
  readonly data: Situation;
}): JSX.Element {
  return (
    <p>
      No salen cuatro: {listOf(data.not_judged.map(({ name }) => name))}. No
      hemos encontrado estudios que aclaren, para España, cuándo son buena o
      mala señal.
    </p>
  );
}

/** Folded: the name of each indicator and the period of its figure. */
export function PeriodsGuide({
  data,
  standings,
}: {
  readonly data: Situation;
  /** In the order of the names. */
  readonly standings: readonly Standing[];
}): JSX.Element {
  return (
    <details>
      <summary>De qué fecha es cada dato</summary>
      <dl className="situation-periods">
        {standings.map(({ id, period }, index) => (
          <div key={id}>
            <dt>{data.indicators[index]?.name}</dt>
            <dd>{capitalise(formatShortPeriod(period))}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
