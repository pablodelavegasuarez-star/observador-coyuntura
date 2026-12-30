import { useEffect, useRef, useState } from "react";
import type { Indicator, IndicatorId } from "./indicator";
import type { Moments } from "./moments";
import { loadMoments } from "./requests";

type Answers = Partial<Record<IndicatorId, Moments | null>>;

interface MomentsAnswer {
  /** undefined: still loading. null: not available. */
  readonly moments: Moments | null | undefined;
  readonly retry: () => void;
}

/** The moments of the indicator on screen, asked for after its own data. Those
    already received are kept: going back to a group does not ask again. */
export function useMoments(data: Indicator | null | undefined): MomentsAnswer {
  const [answers, setAnswers] = useState<Answers>({});
  const visit = useRef<AbortSignal | null>(null);
  const asked = useRef(new Set<IndicatorId>());

  const ask = (indicator: Indicator): void => {
    const signal = visit.current;
    if (signal === null || asked.current.has(indicator.id)) {
      return;
    }
    asked.current.add(indicator.id);
    void loadMoments(indicator, signal).then((answer) => {
      if (!signal.aborted) {
        setAnswers((current) => ({ ...current, [indicator.id]: answer }));
      }
    });
  };

  useEffect(() => {
    const controller = new AbortController();
    const askedInVisit = asked.current;
    visit.current = controller.signal;
    return () => {
      controller.abort();
      askedInVisit.clear();
    };
  }, []);

  useEffect(() => {
    if (data) {
      ask(data);
    }
  }, [data]);

  return {
    moments: data ? answers[data.id] : undefined,
    retry: () => {
      if (data) {
        asked.current.delete(data.id);
        setAnswers((current) => ({ ...current, [data.id]: undefined }));
        ask(data);
      }
    },
  };
}
