import type { CSSProperties, JSX } from "react";
import { useSearch } from "wouter";
import { useIndicators } from "../api/useIndicators";
import { formatLevel, formatPeriod } from "../format/format";
import { findGroup, type IndicatorPage } from "../pages";
import ChartSection from "./ChartSection";
import CrisisComparisons from "./CrisisComparisons";
import GroupSelector from "./GroupSelector";
import HistoryDetails from "./HistoryDetails";
import LatestData from "./LatestData";
import Loading from "./Loading";
import PageHeading from "./PageHeading";
import PageLayout from "./PageLayout";
import ReadingGuide from "./ReadingGuide";
import SourceNote from "./SourceNote";
import Unavailable from "./Unavailable";

interface Props {
  readonly page: IndicatorPage;
}

/** The same page for the 15 indicators, monthly and quarterly. */
export default function IndicatorScreen({ page }: Props): JSX.Element {
  const group = findGroup(page.groups ?? [], useSearch());
  const { id, name } = group ?? page;
  // All the groups at once: each button carries its latest value.
  const { answers, retry } = useIndicators(
    page.groups?.map((item) => item.id) ?? [page.id],
  );
  const data = answers[id];

  return (
    <PageLayout
      header={
        <div className="indicator">
          <div className={page.groups && "with-groups"}>
            <p className="block">{data?.block}</p>
            <PageHeading>{name}</PageHeading>
            {page.groups && group && (
              <GroupSelector
                page={page}
                groups={page.groups}
                selected={group}
                answerOf={(item) => answers[item.id]}
              />
            )}
            <div
              className="figures"
              style={
                {
                  "--unit-lines": page.unitLines,
                  "--changes": page.changes,
                } as CSSProperties
              }
            >
              {data === undefined && <Loading />}
              {data === null && (
                <Unavailable
                  onRetry={() => {
                    retry(id);
                  }}
                />
              )}
              {data && <LatestData data={data} />}
            </div>
            {/* A screen reader hears that the data or the group has changed. */}
            <p className="visually-hidden" role="status">
              {data &&
                `${name}: ${formatLevel(data.latest.value, data)}, ${formatPeriod(data.latest.period)}`}
            </p>
          </div>
          <ChartSection data={data} />
        </div>
      }
    >
      {data && (
        <>
          <CrisisComparisons data={data} />
          <ReadingGuide data={data} />
          <HistoryDetails data={data} />
          <SourceNote source={data.source} />
        </>
      )}
    </PageLayout>
  );
}
