// Generated from docs/api/openapi.json with "npm run api-types" (ADR-016).
// Do not edit it by hand: the CI fails if it does not match.

export interface ApiSchemas {
  Change: Change;
  ComparisonResult: ComparisonResult;
  CrisisComparison: CrisisComparison;
  ErrorResponse: ErrorResponse;
  HealthResponse: HealthResponse;
  IndicatorListResponse: IndicatorListResponse;
  IndicatorSource: IndicatorSource;
  IndicatorSummary: IndicatorSummary;
  MonthlyEpisode: MonthlyEpisode;
  MonthlyIndicatorResponse: MonthlyIndicatorResponse;
  MonthlyObservation: MonthlyObservation;
  QuarterlyEpisode: QuarterlyEpisode;
  QuarterlyIndicatorResponse: QuarterlyIndicatorResponse;
  QuarterlyObservation: QuarterlyObservation;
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
 * The two comparisons with the time before one crisis.
 */
export interface CrisisComparison {
  label: string;
  average: ComparisonResult;
  point: ComparisonResult;
}
/**
 * Body of every error, without internal details.
 */
export interface ErrorResponse {
  detail: string;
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
  block: "Actividad" | "Empleo" | "Confianza" | "Hogares y crédito" | "Vivienda" | "Mercados y precios";
  breakdown_of: "unemployment-rate" | null;
  unit: string;
  adjustment: "Desestacionalizada y corregida de calendario" | "Desestacionalizada" | "Sin ajustar";
  level_decimals: number;
  change_decimals: number;
  yearly_change: Change | null;
  percentile: number | null;
  comparisons: CrisisComparison[];
  source: IndicatorSource;
  frequency: "M";
  late_start: string | null;
  latest: MonthlyObservation;
  monthly_change: Change | null;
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
  block: "Actividad" | "Empleo" | "Confianza" | "Hogares y crédito" | "Vivienda" | "Mercados y precios";
  breakdown_of: "unemployment-rate" | null;
  unit: string;
  adjustment: "Desestacionalizada y corregida de calendario" | "Desestacionalizada" | "Sin ajustar";
  level_decimals: number;
  change_decimals: number;
  yearly_change: Change | null;
  percentile: number | null;
  comparisons: CrisisComparison[];
  source: IndicatorSource;
  frequency: "Q";
  late_start: string | null;
  latest: QuarterlyObservation;
  quarterly_change: Change | null;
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
