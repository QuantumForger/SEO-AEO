/** Keyword Research workspace types. They mirror the Supabase tables in supabase/migrations. */

export type KeywordStatus = 'idea' | 'shortlist' | 'target' | 'rejected';
export const KEYWORD_STATUSES: KeywordStatus[] = ['idea', 'shortlist', 'target', 'rejected'];
export const STATUS_LABEL: Record<KeywordStatus, string> = {
  idea: 'Idea', shortlist: 'Shortlist', target: 'Target', rejected: 'Rejected',
};

export type KeywordSource = 'starter_list' | 'manual' | 'dataforseo_suggestion' | 'search_console';
export const SOURCE_LABEL: Record<KeywordSource, string> = {
  starter_list: 'Starter list',
  manual: 'Added by you',
  dataforseo_suggestion: 'Google Ads suggestion',
  search_console: 'Search Console',
};

export interface TargetPage {
  id: string;
  name: string;
  service: string | null;
  city: string | null;
  status: 'planned' | 'live';
  sort_order: number;
}

export interface ResearchKeyword {
  id: string;
  keyword: string;
  target_page_id: string | null;
  status: KeywordStatus;
  is_primary: boolean;
  source: KeywordSource;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MonthlySearch { year: number; month: number; search_volume: number | null }

/** One reading from Google Ads (via DataForSEO), exactly as returned. */
export interface VolumeReading {
  keyword: string;
  search_volume: number | null;
  competition: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  competition_index: number | null;
  cpc: number | null;
  low_top_of_page_bid: number | null;
  high_top_of_page_bid: number | null;
  monthly_searches: MonthlySearch[] | null;
}

export interface KeywordMetric extends Omit<VolumeReading, 'keyword'> {
  id: string;
  keyword_id: string;
  provider: 'dataforseo_google_ads';
  location_code: number;
  location_name: string;
  language_code: string;
  fetched_at: string;
}

export interface Location { location_code: number; location_name: string; location_type?: string }

/** United States: code 2840 per DataForSEO docs. Other locations are loaded from DataForSEO's free locations list. */
export const US_LOCATION: Location = { location_code: 2840, location_name: 'United States', location_type: 'Country' };

export interface NewKeyword {
  keyword: string;
  target_page_id: string | null;
  source: KeywordSource;
  status?: KeywordStatus;
  notes?: string | null;
}
