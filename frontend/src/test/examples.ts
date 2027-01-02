// Fictitious data of the API contract, for the tests and the local examples.
import frontPage from "../../../docs/api/examples/front-page.fictitious.json";
import questions from "../../../docs/api/examples/front-page-questions.fictitious.json";
import homeSales from "../../../docs/api/examples/indicator-change-not-calculated.fictitious.json";
import list from "../../../docs/api/examples/indicator-list.fictitious.json";
import monthly from "../../../docs/api/examples/indicator-monthly.fictitious.json";
import quarterly from "../../../docs/api/examples/indicator-quarterly.fictitious.json";
import seriesAverages from "../../../docs/api/examples/main-series-averages.fictitious.json";
import seriesMonthly from "../../../docs/api/examples/main-series-monthly.fictitious.json";
import seriesQuarterly from "../../../docs/api/examples/main-series-quarterly.fictitious.json";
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
import type { MainSeries } from "../api/mainSeries";
import type { Moments } from "../api/moments";

// The import types text fields as plain strings; indicator.test.ts proves that
// the examples have these shapes.
/** With the six questions: its own file only has two. */
export const frontPageExample = {
  ...frontPage,
  questions: questions.questions,
} as unknown as FrontPage;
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

type MonthlySeries = Extract<MainSeries, { frequency: "M" }>;
export const monthlySeries = seriesMonthly as MonthlySeries;
export const quarterlySeries = seriesQuarterly as Extract<
  MainSeries,
  { frequency: "Q" }
>;
export const averageSeries = seriesAverages as MonthlySeries;

/** Another monthly series, made up from the example, so that the pairs of "Cara
    a cara" do not repeat the same line. */
function madeUpSeries(
  identity: Pick<
    MonthlySeries,
    "id" | "name" | "measure_text" | "unit" | "source_name"
  >,
  valueOf: (value: number, index: number) => number,
): MonthlySeries {
  const series = monthlySeries.series.map(({ period, value }, index) => ({
    period,
    value: value === null ? null : Number(valueOf(value, index).toFixed(1)),
  }));
  const latest = { ...monthlySeries.latest, ...series.at(-1), flag: null };
  return { ...monthlySeries, ...identity, latest, series };
}

const confidence = madeUpSeries(
  {
    id: "consumer-confidence",
    name: "Confianza del consumidor",
    measure_text: "Saldo de respuestas",
    unit: "Saldo de respuestas",
    source_name: "Eurostat",
  },
  (value, index) => (22 - value) * 4 - 6 + 3 * Math.sin(index / 5),
);
const november = { period: "2026-11", value: -3.4 };
/** With one month more than the others, and with values under zero. */
export const confidenceSeries: MonthlySeries = {
  ...confidence,
  latest: { ...november, flag: null },
  series: [...confidence.series, november],
};
const inflationSeries = madeUpSeries(
  {
    id: "inflation",
    name: "Inflación",
    measure_text: "Variación de los precios en un año",
    unit: "% (tasa interanual)",
    source_name: "Eurostat",
  },
  (value, index) => (26.5 - value) / 2 + 2 * Math.sin(index / 9),
);
const bondSeries = madeUpSeries(
  {
    id: "ten-year-bond-yield",
    name: "Bono a 10 años",
    measure_text: "Interés anual",
    unit: "%",
    source_name: "Banco de España",
  },
  (value, index) => (value - 19) / 2 + 1.5 * Math.cos(index / 40) + 1,
);
const OWN_SERIES: readonly MainSeries[] = [
  monthlySeries,
  quarterlySeries,
  averageSeries,
  confidenceSeries,
  inflationSeries,
  bondSeries,
];

/** The same answer when the last month and May 2014 have no figure. */
export const noDataSeries: MonthlySeries = {
  ...monthlySeries,
  latest: { ...monthlySeries.latest, value: null, flag: null },
  series: monthlySeries.series.map((item) =>
    item.period === monthlySeries.latest.period || item.period === "2014-05"
      ? { ...item, value: null }
      : item,
  ),
};

/** Main series of the contract with the identity of any of the 18 indicators. */
export function mainSeriesOf(id: string): MainSeries | undefined {
  const summary = listExample.indicators.find((item) => item.id === id);
  if (summary === undefined) {
    return undefined;
  }
  const example = summary.frequency === "Q" ? quarterlySeries : monthlySeries;
  return (
    OWN_SERIES.find((item) => item.id === id) ??
    ({ ...example, id: summary.id, name: summary.name } as MainSeries)
  );
}
