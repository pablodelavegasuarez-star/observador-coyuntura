import { isUnemploymentRate, type UnemploymentRate } from "./unemploymentRate";

/** The free server sleeps and takes about a minute to wake up (ADR-001). */
export const TIME_LIMIT_MS = 120_000;
export const RETRY_PAUSE_MS = 3_000;

function pause(milliseconds: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const finish = (): void => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, milliseconds);
    signal.addEventListener("abort", finish);
  });
}

function parse(body: string): UnemploymentRate | null {
  try {
    const data: unknown = JSON.parse(body);
    return isUnemploymentRate(data) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Ask the API for the unemployment rate. Null means "data not available".
 *
 * Any HTTP answer is final. A connection failure is retried until the time
 * limit, because a server that is waking up can look like a broken connection.
 */
export async function loadUnemploymentRate(
  baseUrl: string | undefined,
  cancelled: AbortSignal,
): Promise<UnemploymentRate | null> {
  if (!baseUrl) {
    return null;
  }
  const stop = new AbortController();
  const abort = (): void => {
    stop.abort();
  };
  const limit = setTimeout(abort, TIME_LIMIT_MS);
  cancelled.addEventListener("abort", abort);
  if (cancelled.aborted) {
    abort();
  }

  try {
    while (!stop.signal.aborted) {
      try {
        const response = await fetch(
          `${baseUrl}/indicators/unemployment-rate`,
          {
            signal: stop.signal,
          },
        );
        return response.status === 200 ? parse(await response.text()) : null;
      } catch {
        await pause(RETRY_PAUSE_MS, stop.signal);
      }
    }
    return null;
  } finally {
    clearTimeout(limit);
    cancelled.removeEventListener("abort", abort);
  }
}
