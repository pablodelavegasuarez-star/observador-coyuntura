// Generated from docs/api/openapi.json with "npm run api-types" (ADR-016).
// Do not edit it by hand: the CI fails if it does not match.

export interface ApiSchemas {
  Change: Change;
  ComparisonResult: ComparisonResult;
  CrisisSituation: CrisisSituation;
  ErrorResponse: ErrorResponse;
  FrontPageResponse: FrontPageResponse;
  GradeText: GradeText;
  HealthResponse: HealthResponse;
  IndicatorListResponse: IndicatorListResponse;
  IndicatorSituation: IndicatorSituation;
  IndicatorSource: IndicatorSource;
  IndicatorSummary: IndicatorSummary;
  JudgedIndicator: JudgedIndicator;
  LatestUpdate: LatestUpdate;
  Lead: Lead;
  MonthlyCrisisComparison: MonthlyCrisisComparison;
  MonthlyCurrent: MonthlyCurrent;
  MonthlyEpisode: MonthlyEpisode;
  MonthlyIndicatorResponse: MonthlyIndicatorResponse;
  MonthlyMainSeriesResponse: MonthlyMainSeriesResponse;
  MonthlyMoment: MonthlyMoment;
  MonthlyMomentsResponse: MonthlyMomentsResponse;
  MonthlyObservation: MonthlyObservation;
  MonthlyPoint: MonthlyPoint;
  MonthlyRecord: MonthlyRecord;
  NotJudgedIndicator: NotJudgedIndicator;
  QuarterPosition: QuarterPosition;
  QuarterSituation: QuarterSituation;
  QuarterlyCrisisComparison: QuarterlyCrisisComparison;
  QuarterlyCurrent: QuarterlyCurrent;
  QuarterlyEpisode: QuarterlyEpisode;
  QuarterlyIndicatorResponse: QuarterlyIndicatorResponse;
  QuarterlyMainSeriesResponse: QuarterlyMainSeriesResponse;
  QuarterlyMoment: QuarterlyMoment;
  QuarterlyMomentsResponse: QuarterlyMomentsResponse;
  QuarterlyObservation: QuarterlyObservation;
  QuarterlyPoint: QuarterlyPoint;
  QuarterlyRecord: QuarterlyRecord;
  Question: Question;
  SituationCounts: SituationCounts;
  SituationResponse: SituationResponse;
  TodaySituation: TodaySituation;
  UnusualIndicator: UnusualIndicator;
  YearBefore: YearBefore;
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
 * Just before one crisis: the reference point of its episode.
 */
export interface CrisisSituation {
  label: string;
  headline: string;
  summary: string | null;
  counts: SituationCounts;
  indicators: IndicatorSituation[];
}
/**
 * How many indicators are in each state, with their two totals.
 */
export interface SituationCounts {
  good: number;
  bad: number;
  with_position: number;
  better: number;
  worse: number;
  same: number;
  with_trend: number;
}
/**
 * One indicator at one moment; null means "no data".
 */
export interface IndicatorSituation {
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
  period: string;
  value: number | null;
  position: number | null;
  position_year_before: number | null;
  position_change: number | null;
  is_good: boolean | null;
  trend: ("better" | "worse" | "same") | null;
  grade: number | null;
  grade_text: string | null;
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
  /**
   * @maxItems 6
   */
  questions:
    | []
    | [Question]
    | [Question, Question]
    | [Question, Question, Question]
    | [Question, Question, Question, Question]
    | [Question, Question, Question, Question, Question]
    | [Question, Question, Question, Question, Question, Question];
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
 * A question about the last year, with its answer (4.7).
 */
export interface Question {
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
  question: string;
  answer: string;
  year_before: YearBefore;
}
/**
 * The same period one year before; null means "no data".
 */
export interface YearBefore {
  period: string;
  value: number | null;
}
/**
 * One grade of the position, for the legend.
 */
export interface GradeText {
  grade: number;
  text: string;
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
 * What is measured of an indicator and which way is better.
 */
export interface JudgedIndicator {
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
  frequency: "M" | "Q";
  measure: "level" | "yearly_change";
  unit: string;
  decimals: number;
  calculated: boolean;
  better: "higher" | "lower" | "closer_to_target";
  target: number | null;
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
 * The last month and its value; null means "no data".
 */
export interface MonthlyCurrent {
  period: string;
  value: number | null;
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
  comparison_basis: "point" | "average";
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
 * The main figure of a monthly indicator.
 */
export interface MonthlyMainSeriesResponse {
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
  measure: "level" | "yearly_change" | "average";
  measure_text: string;
  unit: string;
  decimals: number;
  calculated: boolean;
  source_name: "Eurostat" | "INE" | "Banco de España";
  frequency: "M";
  latest: MonthlyObservation;
  series: MonthlyPoint[];
  episodes: MonthlyEpisode[];
}
/**
 * One month of the series; value null means "no data".
 */
export interface MonthlyPoint {
  period: string;
  value: number | null;
}
/**
 * One earlier month; the difference goes from then to now.
 */
export interface MonthlyMoment {
  period: string;
  value: number | null;
  difference: number | null;
}
/**
 * Today against any other month.
 */
export interface MonthlyMomentsResponse {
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
  basis: "point" | "average";
  unit: string;
  difference_unit: "%" | "p. p." | "puntos";
  level_decimals: number;
  change_decimals: number;
  minimum: number | null;
  maximum: number | null;
  frequency: "M";
  current: MonthlyCurrent;
  highest: MonthlyRecord | null;
  lowest: MonthlyRecord | null;
  moments: MonthlyMoment[];
}
/**
 * The month of a record; the most recent one if several look the same.
 */
export interface MonthlyRecord {
  period: string;
  is_current: boolean;
}
/**
 * A main indicator without a known good or bad direction.
 */
export interface NotJudgedIndicator {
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
}
/**
 * One indicator in one quarter: its last month, if it is monthly.
 */
export interface QuarterPosition {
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
  position: number | null;
  grade: number | null;
}
/**
 * One quarter of the history.
 */
export interface QuarterSituation {
  period: string;
  counts: SituationCounts;
  indicators: QuarterPosition[];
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
 * The last quarter and its value; null means "no data".
 */
export interface QuarterlyCurrent {
  period: string;
  value: number | null;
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
  comparison_basis: "point" | "average";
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
/**
 * The main figure of a quarterly indicator.
 */
export interface QuarterlyMainSeriesResponse {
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
  measure: "level" | "yearly_change" | "average";
  measure_text: string;
  unit: string;
  decimals: number;
  calculated: boolean;
  source_name: "Eurostat" | "INE" | "Banco de España";
  frequency: "Q";
  latest: QuarterlyObservation;
  series: QuarterlyPoint[];
  episodes: QuarterlyEpisode[];
}
/**
 * One quarter of the series; value null means "no data".
 */
export interface QuarterlyPoint {
  period: string;
  value: number | null;
}
/**
 * One earlier quarter; the difference goes from then to now.
 */
export interface QuarterlyMoment {
  period: string;
  value: number | null;
  difference: number | null;
}
/**
 * Today against any other quarter.
 */
export interface QuarterlyMomentsResponse {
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
  basis: "point" | "average";
  unit: string;
  difference_unit: "%" | "p. p." | "puntos";
  level_decimals: number;
  change_decimals: number;
  minimum: number | null;
  maximum: number | null;
  frequency: "Q";
  current: QuarterlyCurrent;
  highest: QuarterlyRecord | null;
  lowest: QuarterlyRecord | null;
  moments: QuarterlyMoment[];
}
/**
 * The quarter of a record; the most recent one if several look the same.
 */
export interface QuarterlyRecord {
  period: string;
  is_current: boolean;
}
/**
 * Body of GET /situation.
 */
export interface SituationResponse {
  indicators: JudgedIndicator[];
  not_judged: NotJudgedIndicator[];
  /**
   * @minItems 6
   * @maxItems 6
   */
  grades: [GradeText, GradeText, GradeText, GradeText, GradeText, GradeText];
  episodes: QuarterlyEpisode[];
  today: TodaySituation;
  before_crises: CrisisSituation[];
  quarters: QuarterSituation[];
}
/**
 * The last period of each indicator.
 */
export interface TodaySituation {
  headline: string | null;
  summary: string | null;
  counts: SituationCounts;
  indicators: IndicatorSituation[];
}
