/**
 * Shared, source-agnostic types for the whole dashboard.
 * The UI only knows these shapes. When a mock service is swapped for a real
 * API (GSC, GA4, GBP, DataForSEO…), the adapter maps the API response into
 * these types so no component has to change.
 */

// ───────────────────────── Global filters ─────────────────────────

export type PriorityTag = 'Money' | 'Supporting' | 'Research';
export const PRIORITY_TAGS: PriorityTag[] = ['Money', 'Supporting', 'Research'];

export type DatePreset = '7d' | '28d' | '90d' | '180d' | 'custom';

export interface DateRange {
  preset: DatePreset;
  /** inclusive, ISO yyyy-mm-dd */
  from: string;
  /** inclusive, ISO yyyy-mm-dd */
  to: string;
}

export interface GlobalFilters {
  /** 'all' or a page id from pagesService.getPageOptions() */
  pageId: 'all' | string;
  dateRange: DateRange;
  /** selected tags; an empty array means nothing matches */
  tags: PriorityTag[];
}

// ───────────────────────── Entities ─────────────────────────

export type PageType = 'service' | 'location' | 'supporting';

export interface SitePage {
  id: string;
  path: string;
  title: string;
  type: PageType;
  tag: PriorityTag;
  /** city for location pages */
  city?: string;
}

export type SerpFeature = 'localPack' | 'aiOverview' | 'paa' | 'featuredSnippet';
export const SERP_FEATURES: SerpFeature[] = ['localPack', 'aiOverview', 'paa', 'featuredSnippet'];
export const SERP_FEATURE_LABEL: Record<SerpFeature, string> = {
  localPack: 'Local Pack',
  aiOverview: 'AI Overview',
  paa: 'People Also Ask',
  featuredSnippet: 'Featured Snippet',
};

export interface Keyword {
  id: string;
  keyword: string;
  tag: PriorityTag;
  /** priority keywords drive the avg-rank KPI and rank-movement widget */
  isPriority: boolean;
  /** target (ranking) page id */
  pageId: string;
  city?: string;
  /** est. monthly search volume */
  volume: number;
  /** SERP features that appear for this query */
  features: SerpFeature[];
}

export interface Competitor {
  domain: string;
  name: string;
  isPrimaryBenchmark: boolean;
  isOptional: boolean;
  focus: string;
}

export type AiEngine = 'googleAio' | 'chatgpt' | 'perplexity' | 'gemini';
export const AI_ENGINES: AiEngine[] = ['googleAio', 'chatgpt', 'perplexity', 'gemini'];
export const AI_ENGINE_LABEL: Record<AiEngine, string> = {
  googleAio: 'Google AI Overviews',
  chatgpt: 'ChatGPT Search',
  perplexity: 'Perplexity',
  gemini: 'Gemini',
};

// ───────────────────────── Dashboard payloads ─────────────────────────

export interface KpiValue {
  value: number;
  previous: number;
  /** true when a lower number is better (e.g. rank) */
  lowerIsBetter?: boolean;
  /** text shown under the number, e.g. "14 priority keywords" */
  context?: string;
  /** definition shown on hover */
  definition: string;
}

export interface DashboardKpis {
  organicLeads: KpiValue;
  organicConversions: KpiValue;
  avgPriorityRank: KpiValue;
  aiCitations: KpiValue;
}

export interface PageLeadsRow {
  pageId: string;
  path: string;
  title: string;
  type: PageType;
  tag: PriorityTag;
  leads: number;
  previousLeads: number;
  calls: number;
  forms: number;
  organicSessions: number;
  /** leads / sessions, 0–1 */
  conversionRate: number;
  topKeyword: string | null;
}

export interface RankMovementRow {
  keywordId: string;
  keyword: string;
  tag: PriorityTag;
  pagePath: string;
  volume: number;
  /** rank at end of selected range; null = not in top 100 */
  rank: number | null;
  /** positive = improved (moved up) */
  change7d: number | null;
  change30d: number | null;
}

export interface SerpFeatureEvent {
  id: string;
  date: string;
  feature: SerpFeature;
  type: 'win' | 'loss';
  keywordId: string;
  keyword: string;
  /** competitor that took (loss) or lost (win) the feature, when known */
  competitor: string | null;
}

export interface SerpFeatureSummary {
  feature: SerpFeature;
  wins: number;
  losses: number;
  /** keywords (in filter) where we currently hold the feature */
  held: number;
  /** keywords (in filter) where the feature appears */
  available: number;
}

export interface SerpFeatureReport {
  summary: SerpFeatureSummary[];
  events: SerpFeatureEvent[];
}

export interface AiVisibilityPoint {
  /** bucket start date, ISO */
  date: string;
  label: string;
  googleAio: number;
  chatgpt: number;
  perplexity: number;
  gemini: number;
}

export interface AiVisibilityTrend {
  bucket: 'day' | 'week';
  points: AiVisibilityPoint[];
  /** prompts/keywords tracked for AI answers in the current filter */
  trackedPrompts: number;
}

export type InsightKind = 'opportunity' | 'alert';
export type InsightSeverity = 'high' | 'medium' | 'low';
export type SectionRoute =
  | '/keywords'
  | '/pages-content'
  | '/serp-rankings'
  | '/competition'
  | '/gap-analysis'
  | '/technical-local'
  | '/reports-ai-insights';

export interface Insight {
  id: string;
  kind: InsightKind;
  severity: InsightSeverity;
  title: string;
  detail: string;
  /** est. additional (opportunity) or at-risk (alert) leads per month */
  estLeadsPerMonth: number;
  section: SectionRoute;
  /** query string params for the deep link */
  params: Record<string, string>;
  actionLabel: string;
}

export interface InsightsReport {
  opportunities: Insight[];
  alerts: Insight[];
}

// ───────────────────────── Other sections (used in later steps) ─────────────────────────

export interface TechnicalIssue {
  id: string;
  pageId: string | null;
  category: 'Core Web Vitals' | 'Schema' | 'Indexing' | 'Google Business Profile' | 'Citations/NAP';
  severity: InsightSeverity;
  title: string;
  detail: string;
  estLeadsAtRisk: number;
  detectedOn: string;
}

export interface CompetitorSnapshot {
  domain: string;
  name: string;
  isPrimaryBenchmark: boolean;
  isOptional: boolean;
  /** share of tracked keywords where they rank top 3 */
  top3Share: number;
  localPackShare: number;
  aiCitationShare: number;
  avgRank: number;
}

export interface ContentGap {
  id: string;
  city: string;
  service: string;
  keyword: string;
  volume: number;
  ourRank: number | null;
  bestCompetitor: string;
  bestCompetitorRank: number;
  hasDedicatedPage: boolean;
}

export interface KeywordRow extends Keyword {
  pagePath: string;
  rank: number | null;
}

export interface PageOption {
  id: string;
  label: string;
  path: string;
  group: 'Service pages' | 'Location pages' | 'Supporting pages';
}
