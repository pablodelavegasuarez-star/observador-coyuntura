import { useState, type JSX } from "react";
import { useLocation, useSearch } from "wouter";
import type { IndicatorId } from "../api/indicator";
import type { MainSeries } from "../api/mainSeries";
import { useMainSeries } from "../api/useMainSeries";
import { findPair, isSamePair, pairPath, type Pair } from "../facePair";
import { describeLatest } from "../format/mainSeries";
import { lastMonthOf } from "../format/timeAxis";
import { FACE_NAME, type IndicatorPage } from "../pages";
import PageHeading from "./PageHeading";
import PageLayout from "./PageLayout";
import PairControls from "./PairControls";
import PairGuide from "./PairGuide";
import PairSide from "./PairSide";

type Answer = MainSeries | null | undefined;

/** The charts on screen and the last month of their axis. */
interface Drawn {
  readonly ids: readonly IndicatorId[];
  readonly end: number;
}

const NOTHING_DRAWN: Drawn = { ids: [], end: 0 };

/** Both charts change at once, when the two answers are here, so that the axis
    never moves halfway. Until then, one that was already drawn keeps its own. */
function useDrawn(pair: Pair, upper: Answer, lower: Answer): Drawn {
  const [drawn, setDrawn] = useState(NOTHING_DRAWN);
  if (upper === undefined || lower === undefined) {
    return drawn;
  }
  const next = {
    ids: [pair.arriba.id, pair.abajo.id],
    end: Math.max(
      0,
      ...[upper, lower].map((data) =>
        data === null ? 0 : lastMonthOf(data.latest.period),
      ),
    ),
  };
  if (next.end !== drawn.end || next.ids.some((id, i) => id !== drawn.ids[i])) {
    setDrawn(next);
  }
  return next;
}

function spoken(place: string, page: IndicatorPage, data: Answer): string {
  return `${place}, ${page.name}: ${data ? describeLatest(data) : "no disponible"}.`;
}

/** Two indicators, one over the other and with the same dates. The pair is in
    the address. */
export default function FaceToFaceScreen(): JSX.Element {
  const [, navigate] = useLocation();
  const pair = findPair(useSearch());
  const { arriba, abajo } = pair;
  const { answers, retry } = useMainSeries(arriba.id, abajo.id);
  const [upper, lower] = [answers[arriba.id], answers[abajo.id]];
  const drawn = useDrawn(pair, upper, lower);

  const sides = [
    { page: arriba, data: upper, saysLoading: true },
    { page: abajo, data: lower, saysLoading: upper !== undefined },
  ];
  return (
    <div className="face bands">
      <PageLayout
        header={
          <>
            <PageHeading>{FACE_NAME}</PageHeading>
            <PairControls
              pair={pair}
              onChoose={(chosen) => {
                // Choosing the same pair again adds nothing to the history.
                if (!isSamePair(chosen, pair)) {
                  navigate(pairPath(chosen));
                }
              }}
            />
          </>
        }
        context={
          <PairGuide
            shown={[upper, lower].filter(
              (data): data is MainSeries => data !== undefined && data !== null,
            )}
          />
        }
      >
        <section aria-label="Los dos indicadores">
          {sides.map(({ page, data, saysLoading }) => (
            <PairSide
              key={page.id}
              page={page}
              data={data}
              axisEnd={drawn.ids.includes(page.id) ? drawn.end : null}
              saysLoading={saysLoading}
              onRetry={() => {
                retry(page.id);
              }}
            />
          ))}
          {/* A screen reader hears the new pair without moving the focus. */}
          <p className="visually-hidden" role="status">
            {upper !== undefined &&
              lower !== undefined &&
              `${spoken("Arriba", arriba, upper)} ${spoken("Abajo", abajo, lower)}`}
          </p>
        </section>
      </PageLayout>
    </div>
  );
}
