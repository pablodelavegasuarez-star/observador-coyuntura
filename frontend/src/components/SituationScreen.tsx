import type { CSSProperties, JSX } from "react";
import { useLocation, useSearch } from "wouter";
import type { Situation } from "../api/indicator";
import { findMoment, momentsOf, type SituationMoment } from "../api/situation";
import { useSituation } from "../api/useSituation";
import { keepTogether } from "../format/format";
import { SITUATION_NAME, situationPath } from "../pages";
import { useHasMap } from "../useIsWide";
import CountsSection from "./CountsSection";
import Loading from "./Loading";
import PageHeading from "./PageHeading";
import PageLayout from "./PageLayout";
import SituationGuide from "./SituationGuide";
import SituationList from "./SituationList";
import SituationMap from "./SituationMap";
import { MissingNames } from "./SituationNames";
import Unavailable from "./Unavailable";

/** As long as the longest ones of the API (section 13 of the specification of
    the indicators). Unseen, they keep the place of the others, so that nothing
    moves when the data arrive or the moment changes. */
export const LONGEST_HEADLINE =
  "Más de la mitad está bien, pero son más los que empeoran";
export const LONGEST_SUMMARY =
  "Justo antes de la crisis de 2008, 10 de los 11 indicadores estaban en la mitad buena de su historia. En un año, de los 10 que se pueden comparar, 4 habían ido a peor, 3 a mejor y 3 seguían casi igual.";

function asLongAs(text: string): CSSProperties {
  return { "--longest": JSON.stringify(text) } as CSSProperties;
}

function MomentButtons({
  moments,
  selected,
}: {
  readonly moments: readonly SituationMoment[];
  readonly selected: SituationMoment;
}): JSX.Element {
  const [, navigate] = useLocation();
  return (
    <div className="moment-buttons" role="group" aria-label="Momento">
      {moments.map((moment) => (
        <button
          key={moment.name}
          type="button"
          aria-pressed={moment === selected}
          onClick={() => {
            navigate(situationPath(moment.parameter), {
              // Choosing the same one again adds nothing to the history.
              replace: moment === selected,
            });
          }}
        >
          {moment.name}
        </button>
      ))}
    </div>
  );
}

function Moment({
  data,
  moments,
  moment,
  hasMap,
}: {
  readonly data: Situation;
  readonly moments: readonly SituationMoment[];
  readonly moment: SituationMoment;
  readonly hasMap: boolean;
}): JSX.Element {
  const Drawing = hasMap ? SituationMap : SituationList;
  return (
    <>
      <MomentButtons moments={moments} selected={moment} />
      <h2 className="visually-hidden">{moment.name}</h2>
      <Drawing names={data.indicators} moment={moment} />
      <MissingNames names={data.indicators} moment={moment} />
    </>
  );
}

/** Which indicators are well or badly and which ones get better or worse, today
    and just before each crisis. The API decides everything (rule P1). */
export default function SituationScreen(): JSX.Element {
  const { data, retry } = useSituation();
  const search = useSearch();
  const hasMap = useHasMap();
  const moments = data ? momentsOf(data) : [];
  const moment = findMoment(moments, search);
  return (
    <div className="situation bands">
      <PageLayout
        header={
          <>
            <div className="as-long-as" style={asLongAs(LONGEST_HEADLINE)}>
              <PageHeading tabTitle={SITUATION_NAME}>
                {moment?.headline ?? SITUATION_NAME}
              </PageHeading>
            </div>
            <div
              className="as-long-as situation-summary"
              style={asLongAs(LONGEST_SUMMARY)}
            >
              {data === undefined && <Loading />}
              {data === null && <Unavailable onRetry={retry} />}
              {moment && <p>{keepTogether(moment.summary ?? "Sin dato.")}</p>}
            </div>
            {/* A screen reader hears that the data or the moment changed. */}
            <p className="visually-hidden" role="status">
              {moment &&
                `${moment.name}: ${moment.headline ?? moment.summary ?? "sin dato"}`}
            </p>
          </>
        }
        context={
          data && moment && <SituationGuide data={data} moment={moment} />
        }
      >
        {data !== null && (
          <section className="situation-moment">
            {data && moment && (
              <Moment
                data={data}
                moments={moments}
                moment={moment}
                hasMap={hasMap}
              />
            )}
          </section>
        )}
        {data !== null && <CountsSection data={data} hasMap={hasMap} />}
      </PageLayout>
    </div>
  );
}
