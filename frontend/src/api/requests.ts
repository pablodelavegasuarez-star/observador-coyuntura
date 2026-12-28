// The two questions the site asks the API.
import {
  isIndicator,
  isIndicatorList,
  type Indicator,
  type IndicatorId,
  type IndicatorList,
} from "./indicator";
import { loadAnswer } from "./loadAnswer";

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

export function loadIndicatorList(
  cancelled: AbortSignal,
): Promise<IndicatorList | null> {
  return loadAnswer(
    import.meta.env.VITE_API_BASE_URL,
    "/indicators",
    isIndicatorList,
    cancelled,
  );
}
