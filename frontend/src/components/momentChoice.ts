import type { Moments } from "../api/moments";

export type RecordKind = "highest" | "lowest";

/** What the reader has chosen. It outlives a change of group, but not a change
    of page. */
export interface MomentChoice {
  /** null: nothing yet, so a year ago is shown. */
  readonly period: string | null;
  /** The record asked for, when it is today: a sentence takes the place of the
      row. */
  readonly todayIs: RecordKind | null;
  /** On a phone, whether it is unfolded. */
  readonly isOpen: boolean;
  /** Only what the reader has just chosen is read aloud. */
  readonly isNew: boolean;
}

export const NO_CHOICE: MomentChoice = {
  period: null,
  todayIs: null,
  isOpen: false,
  isNew: false,
};

/** On another group the date stays; the sentence of a record does not. */
export function onAnotherGroup(choice: MomentChoice): MomentChoice {
  return { ...choice, todayIs: null, isNew: false };
}

export function choosePeriod(
  choice: MomentChoice,
  period: string,
): MomentChoice {
  return { ...choice, period, todayIs: null, isNew: true };
}

/** Goes to the date that the API gives. If it is today, the date stays. */
export function chooseRecord(
  choice: MomentChoice,
  moments: Moments,
  record: RecordKind,
): MomentChoice {
  const found = moments[record];
  if (found === null) {
    return choice;
  }
  return found.is_current
    ? { ...choice, todayIs: record, isNew: true }
    : choosePeriod(choice, found.period);
}
