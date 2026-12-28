import type { JSX } from "react";
import { Link } from "wouter";
import type { Indicator } from "../api/indicator";
import { formatLevel, isProvisional } from "../format/format";
import { pagePath, type Group, type IndicatorPage } from "../pages";
import { ProvisionalMark } from "./Marks";

interface Props {
  readonly page: IndicatorPage;
  readonly groups: readonly Group[];
  readonly selected: Group;
  /** undefined: still loading. null: not available. */
  readonly answerOf: (group: Group) => Indicator | null | undefined;
}

function LatestValue({
  data,
}: {
  readonly data: Indicator | null | undefined;
}): JSX.Element {
  if (!data) {
    return <>{data === undefined ? "…" : "no disponible"}</>;
  }
  return (
    <>
      {formatLevel(data.latest.value, data)}
      {data.latest.value !== null && isProvisional(data.latest.flag) && (
        <ProvisionalMark />
      )}
    </>
  );
}

/** Links and not buttons: each group has its own address. */
export default function GroupSelector({
  page,
  groups,
  selected,
  answerOf,
}: Props): JSX.Element {
  return (
    <nav aria-label="Grupo">
      <ul className="groups">
        {groups.map((group) => (
          <li key={group.id}>
            <Link
              href={pagePath(page, group)}
              // Choosing the same group again adds nothing to the history.
              replace={group === selected}
              aria-current={group === selected ? "true" : undefined}
            >
              {group.label}{" "}
              <strong>
                <LatestValue data={answerOf(group)} />
              </strong>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
