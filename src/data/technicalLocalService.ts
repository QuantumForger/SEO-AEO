/**
 * Technical & Local service — site health and Google Business Profile issues.
 * REAL SOURCE (later): PageSpeed Insights / CrUX API (Core Web Vitals), GSC URL Inspection
 * (indexing), schema validation, Google Business Profile APIs (reviews, categories), citation audit.
 */
import type { GlobalFilters, TechnicalIssue } from './types';
import { dateForDaysAgo, rangeWindow } from './dates';
import { pageById } from './filters';
import { simulate } from './simulate';

/** MOCK issues — illustrative only, not an audit of gcfroofs.com. */
const ISSUES: (Omit<TechnicalIssue, 'detectedOn'> & { detectedDaysAgo: number })[] = [
  { id: 't1', pageId: 'loc-pass-christian', category: 'Core Web Vitals', severity: 'high', title: 'Mobile LCP 4.3s on /roofing-pass-christian-ms/',
    detail: 'Hero image is an uncompressed 2.8 MB JPEG. LCP above 4.0s is rated "poor".', estLeadsAtRisk: 1.1, detectedDaysAgo: 9 },
  { id: 't2', pageId: 'home', category: 'Schema', severity: 'medium', title: 'RoofingContractor schema: areaServed missing 5 cities',
    detail: 'Kiln, Perkinston, Lumberton, Carriere and Purvis are not listed in areaServed.', estLeadsAtRisk: 0.9, detectedDaysAgo: 21 },
  { id: 't3', pageId: 'storm-inspection', category: 'Schema', severity: 'medium', title: 'Structured data errors in FAQ block on storm inspection page',
    detail: '2 Question items are missing acceptedAnswer, so the markup does not validate.', estLeadsAtRisk: 0.7, detectedDaysAgo: 4 },
  { id: 't4', pageId: null, category: 'Google Business Profile', severity: 'medium', title: '6 Google reviews without an owner reply for 7+ days',
    detail: 'Includes two storm-claim reviews mentioning insurance adjusters.', estLeadsAtRisk: 0.8, detectedDaysAgo: 3 },
  { id: 't5', pageId: null, category: 'Citations/NAP', severity: 'low', title: 'Phone number mismatch on 2 directory listings',
    detail: 'Listings show an old tracking number; NAP should match the Google Business Profile.', estLeadsAtRisk: 0.4, detectedDaysAgo: 40 },
  { id: 't6', pageId: 'insulation', category: 'Indexing', severity: 'low', title: '/attic-insulation/ is "Crawled – currently not indexed"',
    detail: 'Thin content (≈280 words) and no internal links from service pages.', estLeadsAtRisk: 0.3, detectedDaysAgo: 30 },
];

export function computeTechnicalIssues(f: GlobalFilters): TechnicalIssue[] {
  const { endAgo } = rangeWindow(f.dateRange);
  return ISSUES.filter((i) => i.detectedDaysAgo >= endAgo)
    .filter((i) => f.pageId === 'all' || i.pageId === f.pageId)
    // site-wide issues (GBP, citations) affect lead generation, so they count as Money
    .filter((i) => f.tags.includes(i.pageId == null ? 'Money' : pageById(i.pageId)!.tag))
    .map(({ detectedDaysAgo, ...rest }) => ({ ...rest, detectedOn: dateForDaysAgo(detectedDaysAgo) }));
}

export const technicalLocalService = {
  getTechnicalIssues: (f: GlobalFilters) => simulate('technical', () => computeTechnicalIssues(f)),
};
