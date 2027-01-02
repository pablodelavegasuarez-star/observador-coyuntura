// The questions the site asks the API.
import { isFrontPage } from "./frontPage";
import {
  isIndicator,
  type FrontPage,
  type Indicator,
  type IndicatorId,
  type Situation,
} from "./indicator";
import { loadAnswer } from "./loadAnswer";
import { isMainSeries, type MainSeries } from "./mainSeries";
import { isMoments, type Moments } from "./moments";
import { isSituation } from "./situation";

export function loadIndicator(
  id: IndicatorId,
  cancelled: AbortSignal,
): Promise<Indicator | null> {
  // An answer about another indicator would be shown under the wrong name.
  const isRequested = (data: unknown): data is Indicator =>
    isIndicator(data) && data.id === id;
  return loadAnswer(
    import.meta.env.VITE_API_BASE_URL,
    `/indicators/${id}`,
    isRequested,
    cancelled,
  );
}

/** Today against the other periods. It has to be about the same indicator and
    the same measure, or it would be compared with something else. */
export function loadMoments(
  { id, frequency, comparison_basis: basis }: Indicator,
  cancelled: AbortSignal,
): Promise<Moments | null> {
  const isRequested = (data: unknown): data is Moments =>
    isMoments(data) &&
    data.id === id &&
    data.frequency === frequency &&
    data.basis === basis;
  return loadAnswer(
    import.meta.env.VITE_API_BASE_URL,
    `/indicators/${id}/moments`,
    isRequested,
    cancelled,
  );
}

/** The main figure of an indicator since 2000. */
export function loadMainSeries(
  id: IndicatorId,
  cancelled: AbortSignal,
): Promise<MainSeries | null> {
  const isRequested = (data: unknown): data is MainSeries =>
    isMainSeries(data) && data.id === id;
  return loadAnswer(
    import.meta.env.VITE_API_BASE_URL,
    `/indicators/${id}/main-series`,
    isRequested,
    cancelled,
  );
}

export function loadFrontPage(
  cancelled: AbortSignal,
): Promise<FrontPage | null> {
  return loadAnswer(
    import.meta.env.VITE_API_BASE_URL,
    "/front-page",
    isFrontPage,
    cancelled,
  );
}

export function loadSituation(
  cancelled: AbortSignal,
): Promise<Situation | null> {
  return loadAnswer(
    import.meta.env.VITE_API_BASE_URL,
    "/situation",
    isSituation,
    cancelled,
  );
}
