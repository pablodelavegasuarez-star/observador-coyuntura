import { useEffect, useRef, useState } from "react";
import type { IndicatorId } from "./indicator";
import type { MainSeries } from "./mainSeries";
import { loadMainSeries } from "./requests";

type Answers = Partial<Record<IndicatorId, MainSeries | null>>;

interface MainSeriesAnswers {
  /** Missing: still loading. null: not available. */
  readonly answers: Answers;
  readonly retry: (id: IndicatorId) => void;
}

/** The two chosen series and no other. Each answer is kept under its own
    indicator, so a late one never takes the place of another, and going back to
    it does not ask again. What is no longer chosen stops being asked. */
export function useMainSeries(
  upper: IndicatorId,
  lower: IndicatorId,
): MainSeriesAnswers {
  const [answers, setAnswers] = useState<Answers>({});
  const pending = useRef(new Map<IndicatorId, AbortController>());
  const answered = useRef(new Set<IndicatorId>());

  const ask = (id: IndicatorId): void => {
    if (pending.current.has(id) || answered.current.has(id)) {
      return;
    }
    const controller = new AbortController();
    pending.current.set(id, controller);
    void loadMainSeries(id, controller.signal).then((answer) => {
      if (!controller.signal.aborted) {
        pending.current.delete(id);
        answered.current.add(id);
        setAnswers((current) => ({ ...current, [id]: answer }));
      }
    });
  };

  useEffect(() => {
    for (const [id, controller] of pending.current) {
      if (id !== upper && id !== lower) {
        controller.abort();
        pending.current.delete(id);
      }
    }
    ask(upper);
    ask(lower);
  }, [upper, lower]);

  useEffect(() => {
    const asked = pending.current;
    return () => {
      for (const controller of asked.values()) {
        controller.abort();
      }
      asked.clear();
    };
  }, []);

  return {
    answers,
    retry: (id) => {
      answered.current.delete(id);
      setAnswers((current) => ({ ...current, [id]: undefined }));
      ask(id);
    },
  };
}
