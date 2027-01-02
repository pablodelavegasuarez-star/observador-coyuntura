// What the front page highlights, and its check on arrival. As with the
// indicators, unknown fields are ignored.
import { INDICATOR_PAGES } from "../pages";
import {
  isDay,
  isListOf,
  isObject,
  isText,
  orNull,
  shortChange,
  type Check,
  type FrontPage,
  type Indicator,
  type IndicatorChange,
} from "./indicator";
import type { Lead } from "./schema";

export type ChangeField = Lead["change"];

const CHANGES: readonly unknown[] = [
  "monthly_change",
  "quarterly_change",
  "yearly_change",
] satisfies ChangeField[];

/** The change that the front page names; null if the indicator has not got it. */
export function changeOf(
  data: Indicator,
  field: ChangeField,
): IndicatorChange | null {
  if (field === "yearly_change") {
    return data.yearly_change;
  }
  const isShort =
    field === (data.frequency === "M" ? "monthly_change" : "quarterly_change");
  return isShort ? shortChange(data) : null;
}

/** One of the 15: without a page there would be nowhere to link to. */
function hasPage(data: unknown): boolean {
  return isObject(data) && INDICATOR_PAGES.some((page) => page.id === data.id);
}

function isChangeField(data: unknown): boolean {
  return CHANGES.includes(data);
}

function idOf(data: unknown): unknown {
  return isObject(data) ? data.id : undefined;
}

function isShortListOf(data: unknown, most: number, check: Check): boolean {
  return (
    isListOf(data, (item) => hasPage(item) && check(item)) &&
    data.length <= most &&
    new Set(data.map(idOf)).size === data.length
  );
}

export function isFrontPage(data: unknown): data is FrontPage {
  if (!isObject(data)) {
    return false;
  }
  const { lead, unusual, latest_updates: updates, questions } = data;
  const isLead =
    lead === null ||
    (isObject(lead) &&
      hasPage(lead) &&
      isText(lead.headline) &&
      isChangeField(lead.change));
  return (
    isLead &&
    isShortListOf(
      unusual,
      3,
      (item) =>
        isObject(item) &&
        isChangeField(item.change) &&
        isText(item.phrase) &&
        item.id !== idOf(lead),
    ) &&
    isShortListOf(
      updates,
      5,
      (item) =>
        isObject(item) &&
        isText(item.headline) &&
        isDay(item.first_captured_on),
    ) &&
    isShortListOf(
      questions,
      6,
      (item) =>
        isObject(item) &&
        isText(item.question) &&
        isText(item.answer) &&
        isObject(item.year_before) &&
        isText(item.year_before.period) &&
        orNull(Number.isFinite)(item.year_before.value),
    ) &&
    // The one that opens is the first of the latest updates.
    Array.isArray(updates) &&
    idOf(updates[0]) === idOf(lead)
  );
}
