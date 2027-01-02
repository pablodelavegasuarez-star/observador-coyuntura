// Fictitious data of the API contract, for the tests and the local examples.
import frontPage from "../../../docs/api/examples/front-page.fictitious.json";
import homeSales from "../../../docs/api/examples/indicator-change-not-calculated.fictitious.json";
import list from "../../../docs/api/examples/indicator-list.fictitious.json";
import monthly from "../../../docs/api/examples/indicator-monthly.fictitious.json";
import quarterly from "../../../docs/api/examples/indicator-quarterly.fictitious.json";
import momentsAverages from "../../../docs/api/examples/moments-averages.fictitious.json";
import momentsMonthly from "../../../docs/api/examples/moments-monthly.fictitious.json";
import momentsQuarterly from "../../../docs/api/examples/moments-quarterly.fictitious.json";
import situation from "../../../docs/api/examples/situation.fictitious.json";
import type {
  FrontPage,
  Indicator,
  IndicatorList,
  Situation,
} from "../api/indicator";
import type { Moments } from "../api/moments";

// The import types text fields as plain strings; indicator.test.ts proves that
// the examples have these shapes.
export const frontPageExample = frontPage as unknown as FrontPage;
export const situationExample = situation as unknown as Situation;
export const listExample = list as IndicatorList;
export const monthlyExample = monthly as Extract<Indicator, { frequency: "M" }>;
export const quarterlyExample = quarterly as Extract<
  Indicator,
  { frequency: "Q" }
>;
export const homeSalesExample = homeSales as typeof monthlyExample;

export const monthlyMoments = momentsMonthly as Extract<
  Moments,
  { frequency: "M" }
>;
export const quarterlyMoments = momentsQuarterly as Extract<
  Moments,
  { frequency: "Q" }
>;
export const averageMoments = momentsAverages as typeof monthlyMoments;

const empty = { ...monthlyExample.latest, value: null, flag: null };

/** The same answer when the last month and May 2014 have no figure. */
export const noDataExample: typeof monthlyExample = {
  ...monthlyExample,
  latest: empty,
  percentile: null,
  monthly_change: { ...monthlyExample.monthly_change!, value: null },
  yearly_change: { ...monthlyExample.yearly_change!, value: null },
  comparisons: monthlyExample.comparisons.map((item) => ({
    ...item,
    average: { ...item.average, current: null, difference: null },
    point: { ...item.point, current: null, difference: null },
  })),
  series: monthlyExample.series.map((item) =>
    item.period === empty.period
      ? empty
      : item.period === "2014-05"
        ? { ...item, value: null, flag: null }
        : item,
  ),
  source: { ...monthlyExample.source, updated_on: null },
};

/** Answer of the contract with the identity of any of the 18 indicators. */
export function exampleOf(id: string): Indicator | undefined {
  const summary = listExample.indicators.find((item) => item.id === id);
  if (summary === undefined || id === homeSalesExample.id) {
    return summary && homeSalesExample;
  }
  const example = summary.frequency === "Q" ? quarterlyExample : monthlyExample;
  return { ...example, ...summary } as Indicator;
}

/** The moments when the last month has no figure. */
export const noDataMoments: typeof monthlyMoments = {
  ...monthlyMoments,
  current: { ...monthlyMoments.current, value: null },
  moments: monthlyMoments.moments.map((item) => ({
    ...item,
    value: item.period === "2014-05" ? null : item.value,
    difference: null,
  })),
};

/** Moments of the contract with the identity of any of the 18 indicators. */
export function momentsOf(id: string): Moments | undefined {
  const summary = listExample.indicators.find((item) => item.id === id);
  if (summary === undefined || id === averageMoments.id) {
    return summary && averageMoments;
  }
  const example = summary.frequency === "Q" ? quarterlyMoments : monthlyMoments;
  return { ...example, id: summary.id } as Moments;
}
