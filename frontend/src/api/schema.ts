// Generated from docs/api/openapi.json with "npm run api-types" (ADR-016).
// Do not edit it by hand: the CI fails if it does not match.

export interface ApiSchemas {
  Change: Change;
  ComparisonResult: ComparisonResult;
  ErrorResponse: ErrorResponse;
  FrontPageResponse: FrontPageResponse;
  HealthResponse: HealthResponse;
  IndicatorListResponse: IndicatorListResponse;
  IndicatorSource: IndicatorSource;
  IndicatorSummary: IndicatorSummary;
  LatestUpdate: LatestUpdate;
  Lead: Lead;
  MonthlyCrisisComparison: MonthlyCrisisComparison;
  MonthlyEpisode: MonthlyEpisode;
  MonthlyIndicatorResponse: MonthlyIndicatorResponse;
  MonthlyObservation: MonthlyObservation;
  QuarterlyCrisisComparison: QuarterlyCrisisComparison;
  QuarterlyEpisode: QuarterlyEpisode;
  QuarterlyIndicatorResponse: QuarterlyIndicatorResponse;
  QuarterlyObservation: QuarterlyObservation;
  UnusualIndicator: UnusualIndicator;
}
/**
 * Change of the last period, published by the source or calculated (R8).
 *
 * value null: the change exists but a figure is missing. A change that the
 * indicator does not have (rule R2) is a null instead of this object.
 */
export interface Change {
  value: number | null;
  unit: "%" | "p. p." | "puntos";
  calculated: boolean;
  flag: string | null;
  percentile: number | null;
}
/**
 * Before the crisis against now (spec section 7).
 */
export interface ComparisonResult {
  reference: number | null;
  current: number | null;
  difference: number | null;
  unit: "%" | "p. p." | "puntos";
}
/**
 * Body of every error, without internal details.
 */
export interface ErrorResponse {
  detail: string;
}
/**
 * Body of GET /front-page.
 */
export interface FrontPageResponse {
  lead: Lead | null;
  /**
   * @maxItems 3
   */
  unusual:
    | []
    | [UnusualIndicator]
    | [UnusualIndicator, UnusualIndicator]
    | [UnusualIndicator, UnusualIndicator, UnusualIndicator];
  /**
   * @maxItems 5
   */
  latest_updates:
    | []
    | [LatestUpdate]
    | [LatestUpdate, LatestUpdate]
    | [LatestUpdate, LatestUpdate, LatestUpdate]
    | [LatestUpdate, LatestUpdate, LatestUpdate, LatestUpdate]
    | [LatestUpdate, LatestUpdate, LatestUpdate, LatestUpdate, LatestUpdate];
}
/**
 * The indicator that opens the front page (4.1).
 */
export interface Lead {
  id:
    | "gdp"
    | "industrial-production"
    | "capital-goods-production"
    | "household-consumption"
    | "unemployment-rate"
    | "construction-employment-expectations"
    | "consumer-confidence"
    | "capacity-utilisation"
    | "household-debt"
    | "household-financing-growth"
    | "household-saving-rate"
    | "doubtful-loans-ratio"
    | "home-sales"
    | "ten-year-bond-yield"
    | "inflation"
    | "unemployment-rate-men"
    | "unemployment-rate-women"
    | "unemployment-rate-under-25";
  headline: string;
  change: "monthly_change" | "quarterly_change" | "yearly_change";
}
/**
 * An indicator out of the ordinary (4.2).
 */
export interface UnusualIndicator {
  id:
    | "gdp"
    | "industrial-production"
    | "capital-goods-production"
    | "household-consumption"
    | "unemployment-rate"
    | "construction-employment-expectations"
    | "consumer-confidence"
    | "capacity-utilisation"
    | "household-debt"
    | "household-financing-growth"
    | "household-saving-rate"
    | "doubtful-loans-ratio"
    | "home-sales"
    | "ten-year-bond-yield"
    | "inflation"
    | "unemployment-rate-men"
    | "unemployment-rate-women"
    | "unemployment-rate-under-25";
  change: "monthly_change" | "quarterly_change" | "yearly_change";
  phrase: string;
}
/**
 * An indicator in the list of the latest updates (4.1).
 */
export interface LatestUpdate {
  id:
    | "gdp"
    | "industrial-production"
    | "capital-goods-production"
    | "household-consumption"
    | "unemployment-rate"
    | "construction-employment-expectations"
    | "consumer-confidence"
    | "capacity-utilisation"
    | "household-debt"
    | "household-financing-growth"
    | "household-saving-rate"
    | "doubtful-loans-ratio"
    | "home-sales"
    | "ten-year-bond-yield"
    | "inflation"
    | "unemployment-rate-men"
    | "unemployment-rate-women"
    | "unemployment-rate-under-25";
  headline: string;
  first_captured_on: string;
}
/**
 * Body returned by the health check endpoint.
 */
export interface HealthResponse {
  status: "ok";
}
/**
 * Body of GET /indicators, in the order of the contract.
 */
export interface IndicatorListResponse {
  indicators: IndicatorSummary[];
}
/**
 * What identifies an indicator; it needs no database.
 */
export interface IndicatorSummary {
  id:
    | "gdp"
    | "industrial-production"
    | "capital-goods-production"
    | "household-consumption"
    | "unemployment-rate"
    | "construction-employment-expectations"
    | "consumer-confidence"
    | "capacity-utilisation"
    | "household-debt"
    | "household-financing-growth"
    | "household-saving-rate"
    | "doubtful-loans-ratio"
    | "home-sales"
    | "ten-year-bond-yield"
    | "inflation"
    | "unemployment-rate-men"
    | "unemployment-rate-women"
    | "unemployment-rate-under-25";
  name: string;
  block: "Actividad" | "Empleo" | "Confianza" | "Hogares y crédito" | "Vivienda" | "Mercados y precios";
  frequency: "M" | "Q";
  breakdown_of: "unemployment-rate" | null;
}
/**
 * Source of the level; the dates are calendar days in Madrid.
 */
export interface IndicatorSource {
  name: "Eurostat" | "INE" | "Banco de España";
  series_code: string;
  url: string;
  updated_on: string | null;
  fetched_on: string;
}
/**
 * Comparisons of a monthly series with the time before one crisis.
 */
export interface MonthlyCrisisComparison {
  label: string;
  average: ComparisonResult;
  point: ComparisonResult;
  point_reference_period: string;
}
/**
 * Months marked as recession, both included (spec section 6).
 */
export interface MonthlyEpisode {
  label: string;
  first_month: string;
  last_month: string;
}
/**
 * An indicator with monthly data.
 */
export interface MonthlyIndicatorResponse {
  id:
    | "gdp"
    | "industrial-production"
    | "capital-goods-production"
    | "household-consumption"
    | "unemployment-rate"
    | "construction-employment-expectations"
    | "consumer-confidence"
    | "capacity-utilisation"
    | "household-debt"
    | "household-financing-growth"
    | "household-saving-rate"
    | "doubtful-loans-ratio"
    | "home-sales"
    | "ten-year-bond-yield"
    | "inflation"
    | "unemployment-rate-men"
    | "unemployment-rate-women"
    | "unemployment-rate-under-25";
  name: string;
  technical_name: string | null;
  what_it_measures: string;
  block: "Actividad" | "Empleo" | "Confianza" | "Hogares y crédito" | "Vivienda" | "Mercados y precios";
  breakdown_of: "unemployment-rate" | null;
  unit: string;
  adjustment: "Desestacionalizada y corregida de calendario" | "Desestacionalizada" | "Sin ajustar";
  level_decimals: number;
  change_decimals: number;
  yearly_change: Change | null;
  percentile: number | null;
  history_minimum: number | null;
  history_maximum: number | null;
  source: IndicatorSource;
  frequency: "M";
  late_start: string | null;
  latest: MonthlyObservation;
  monthly_change: Change | null;
  comparisons: MonthlyCrisisComparison[];
  series: MonthlyObservation[];
  episodes: MonthlyEpisode[];
}
/**
 * One month of the series; value null means "no data".
 */
export interface MonthlyObservation {
  period: string;
  value: number | null;
  flag: string | null;
}
/**
 * Comparisons of a quarterly series with the time before one crisis.
 */
export interface QuarterlyCrisisComparison {
  label: string;
  average: ComparisonResult;
  point: ComparisonResult;
  point_reference_period: string;
}
/**
 * Quarters marked as recession, both included (spec section 6).
 */
export interface QuarterlyEpisode {
  label: string;
  first_quarter: string;
  last_quarter: string;
}
/**
 * An indicator with quarterly data.
 */
export interface QuarterlyIndicatorResponse {
  id:
    | "gdp"
    | "industrial-production"
    | "capital-goods-production"
    | "household-consumption"
    | "unemployment-rate"
    | "construction-employment-expectations"
    | "consumer-confidence"
    | "capacity-utilisation"
    | "household-debt"
    | "household-financing-growth"
    | "household-saving-rate"
    | "doubtful-loans-ratio"
    | "home-sales"
    | "ten-year-bond-yield"
    | "inflation"
    | "unemployment-rate-men"
    | "unemployment-rate-women"
    | "unemployment-rate-under-25";
  name: string;
  technical_name: string | null;
  what_it_measures: string;
  block: "Actividad" | "Empleo" | "Confianza" | "Hogares y crédito" | "Vivienda" | "Mercados y precios";
  breakdown_of: "unemployment-rate" | null;
  unit: string;
  adjustment: "Desestacionalizada y corregida de calendario" | "Desestacionalizada" | "Sin ajustar";
  level_decimals: number;
  change_decimals: number;
  yearly_change: Change | null;
  percentile: number | null;
  history_minimum: number | null;
  history_maximum: number | null;
  source: IndicatorSource;
  frequency: "Q";
  late_start: string | null;
  latest: QuarterlyObservation;
  quarterly_change: Change | null;
  comparisons: QuarterlyCrisisComparison[];
  series: QuarterlyObservation[];
  episodes: QuarterlyEpisode[];
}
/**
 * One quarter of the series; value null means "no data".
 */
export interface QuarterlyObservation {
  period: string;
  value: number | null;
  flag: string | null;
}
