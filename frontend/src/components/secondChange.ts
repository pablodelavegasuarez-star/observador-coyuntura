import {
  shortChange,
  type Indicator,
  type IndicatorChange,
} from "../api/indicator";
import { PERIOD_WORDS } from "../format/format";
import type { IndicatorPage } from "../pages";

/** With the level goes the yearly change, or the short one if it has no other;
    with the yearly change, the short one (section 4.5). */
export function secondChange(
  page: IndicatorPage,
  data: Indicator,
): { readonly change: IndicatorChange; readonly term: string } | null {
  const yearly = page.figure === "level" ? data.yearly_change : null;
  const change = yearly ?? shortChange(data);
  return (
    change && {
      change,
      term: yearly ? "en un año" : `en un ${PERIOD_WORDS[data.frequency].one}`,
    }
  );
}
