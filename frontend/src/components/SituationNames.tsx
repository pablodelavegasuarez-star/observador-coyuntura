import type { JSX } from "react";
import { Link } from "wouter";
import type { Situation } from "../api/indicator";
import {
  isPlaceable,
  type SituationMoment,
  type Standing,
} from "../api/situation";
import { goodOrBad } from "../format/situationTexts";
import { pageOf, pagePath } from "../pages";

export type Names = Situation["indicators"];

export interface MomentProps {
  /** The indicators with their names, in the order of the API. */
  readonly names: Names;
  readonly moment: SituationMoment;
}

/** The name of an indicator, which leads to its page. */
export function NameLink({
  id,
  names,
}: {
  readonly id: Standing["id"];
  readonly names: Names;
}): JSX.Element {
  const page = pageOf(id);
  const name = names.find((item) => item.id === id)?.name ?? "";
  return page ? <Link href={pagePath(page)}>{name}</Link> : <>{name}</>;
}

/** Those that cannot be in the map nor in the list, and why. */
export function MissingNames({
  names,
  moment,
}: MomentProps): JSX.Element | null {
  const missing = moment.indicators.filter((item) => !isPlaceable(item));
  if (missing.length === 0) {
    return null;
  }
  return (
    <ul className="missing-names">
      {missing.map(({ id, is_good }) => (
        <li key={id}>
          {is_good === null
            ? "Sin dato: "
            : "Sin comparación con hace un año: "}
          <NameLink id={id} names={names} />
          {is_good !== null && `, ${goodOrBad(is_good)}`}
        </li>
      ))}
    </ul>
  );
}
