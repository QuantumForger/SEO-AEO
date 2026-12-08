/**
 * Where a number comes from. Every widget must declare one, so nothing on
 * screen can appear without saying whether it is real or made up.
 */
export type DataSource = 'sample' | 'google-ads' | 'search-console';

export const SOURCE_INFO: Record<DataSource, { label: string; detail: string; real: boolean }> = {
  sample: {
    label: 'Sample data · not real',
    detail: 'Made-up numbers used only to design this layout. They are not from gcfroofs.com, Google, or any tool.',
    real: false,
  },
  'google-ads': {
    label: 'Google Ads via DataForSEO',
    detail: 'Real Google Ads keyword data, pulled through your DataForSEO account and saved with the location and date it was measured.',
    real: true,
  },
  'search-console': {
    label: 'Google Search Console',
    detail: 'Real clicks, impressions and positions for gcfroofs.com, reported by Google Search Console.',
    real: true,
  },
};

/** Every dashboard service is still backed by src/data/mock. Change an entry only when that service reads a real API. */
export const DASHBOARD_SOURCE: DataSource = 'sample';
