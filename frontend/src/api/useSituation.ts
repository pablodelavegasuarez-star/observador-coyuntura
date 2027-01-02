import { useEffect, useState } from "react";
import { loadSituation } from "./requests";
import type { Situation } from "./indicator";

interface SituationAnswer {
  /** undefined: still loading. null: not available. */
  readonly data: Situation | null | undefined;
  readonly retry: () => void;
}

/** One answer has the four moments: choosing another one asks for nothing. */
export function useSituation(): SituationAnswer {
  const [data, setData] = useState<Situation | null>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void loadSituation(controller.signal).then((answer) => {
      if (!controller.signal.aborted) {
        setData(answer);
      }
    });
    return () => {
      controller.abort();
    };
  }, [attempt]);

  return {
    data,
    retry: () => {
      setData(undefined);
      setAttempt((current) => current + 1);
    },
  };
}
