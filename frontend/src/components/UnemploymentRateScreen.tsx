import { useEffect, useState, type JSX } from "react";
import { loadUnemploymentRate } from "../api/loadUnemploymentRate";
import type { UnemploymentRate } from "../api/unemploymentRate";
import ChartDetails from "./ChartDetails";
import ChartSection from "./ChartSection";
import Loading from "./Loading";
import PageLayout from "./PageLayout";
import ReadingNotes from "./ReadingNotes";
import SourceNote from "./SourceNote";
import Unavailable from "./Unavailable";
import UnemploymentSummary from "./UnemploymentSummary";

interface Props {
  readonly onRetry: () => void;
}

/** One attempt to get and show the data. To retry, mount it again. */
export default function UnemploymentRateScreen({
  onRetry,
}: Props): JSX.Element {
  // undefined: still loading. null: not available.
  const [data, setData] = useState<UnemploymentRate | null | undefined>();

  useEffect(() => {
    const attempt = new AbortController();
    void loadUnemploymentRate(
      import.meta.env.VITE_API_BASE_URL,
      attempt.signal,
    ).then((result) => {
      if (!attempt.signal.aborted) {
        setData(result);
      }
    });
    return () => {
      attempt.abort();
    };
  }, []);

  if (data === undefined) {
    return (
      <PageLayout>
        <Loading />
      </PageLayout>
    );
  }
  if (data === null) {
    return (
      <PageLayout>
        <Unavailable onRetry={onRetry} />
      </PageLayout>
    );
  }
  return (
    <PageLayout
      header={
        <>
          <UnemploymentSummary data={data} />
          <ChartSection data={data} />
        </>
      }
    >
      <ReadingNotes data={data} />
      <ChartDetails data={data} />
      <SourceNote source={data.source} />
    </PageLayout>
  );
}
