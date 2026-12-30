import type { Indicator, IndicatorId } from "./indicator";
import { TIME_LIMIT_MS } from "./loadAnswer";
import { loadIndicator } from "./requests";

/** With the front page itself, six requests at once: the free server answers
    them almost one by one, so the first ones asked arrive first. */
export const INDICATORS_AT_ONCE = 5;

/** Asks for them in order, a few at a time. The queue can be reordered while it
    advances. All share one time limit: if there is no connection, the last ones
    do not wait for the limit of the first ones. */
export async function askInTurn(
  queue: IndicatorId[],
  cancelled: AbortSignal,
  receive: (id: IndicatorId, answer: Indicator | null) => void,
): Promise<void> {
  const stop = new AbortController();
  const abort = (): void => {
    stop.abort();
  };
  const limit = setTimeout(abort, TIME_LIMIT_MS);
  cancelled.addEventListener("abort", abort);
  const askNext = async (): Promise<void> => {
    let id = queue.shift();
    while (id !== undefined && !cancelled.aborted) {
      receive(id, await loadIndicator(id, stop.signal));
      id = queue.shift();
    }
  };
  await Promise.all(Array.from({ length: INDICATORS_AT_ONCE }, askNext));
  clearTimeout(limit);
  cancelled.removeEventListener("abort", abort);
}
