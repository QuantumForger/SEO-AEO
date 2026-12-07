/**
 * MOCK SEED DATA — Frontline Roofing (gcfroofs.com)
 *
 * Everything in this file is illustrative mock data for UI development.
 * URL paths are ASSUMED (not crawled from gcfroofs.com), search volumes are
 * plausible estimates for small South-Mississippi markets, not measured values.
 * Replace via the services in /src/data once real sources are connected.
 */
import type { Competitor, Keyword, SitePage } from '../types';

export const OUR_DOMAIN = 'gcfroofs.com';

export const PAGES: SitePage[] = [
  // ── Money: service pages
  { id: 'storm-inspection', path: '/storm-damage-roof-inspection/', title: 'Storm Damage Inspection & Insurance Claims', type: 'service', tag: 'Money' },
  { id: 'emergency-tarp', path: '/emergency-roof-tarping/', title: 'Emergency Roof Tarp-Up', type: 'service', tag: 'Money' },
  { id: 'shingle-replacement', path: '/shingle-roof-replacement/', title: 'Shingle Roof Replacement', type: 'service', tag: 'Money' },
  { id: 'metal-roofing', path: '/metal-roof-replacement/', title: 'Metal Roof Replacement', type: 'service', tag: 'Money' },
  { id: 'roof-repair', path: '/roof-repair/', title: 'Roof Repair', type: 'service', tag: 'Money' },
  { id: 'commercial', path: '/commercial-roofing/', title: 'Commercial Roofing & Maintenance Plans', type: 'service', tag: 'Money' },
  { id: 'financing', path: '/roof-financing/', title: 'Roof Financing', type: 'service', tag: 'Money' },
  // ── Money: location pages
  { id: 'loc-hattiesburg', path: '/roofing-hattiesburg-ms/', title: 'Roofing Contractor Hattiesburg, MS', type: 'location', tag: 'Money', city: 'Hattiesburg' },
  { id: 'loc-gulfport', path: '/roofing-gulfport-ms/', title: 'Roofing Contractor Gulfport, MS', type: 'location', tag: 'Money', city: 'Gulfport' },
  { id: 'loc-picayune', path: '/roofing-picayune-ms/', title: 'Roofing Contractor Picayune, MS', type: 'location', tag: 'Money', city: 'Picayune' },
  { id: 'loc-poplarville', path: '/roofing-poplarville-ms/', title: 'Roofing Contractor Poplarville, MS', type: 'location', tag: 'Money', city: 'Poplarville' },
  { id: 'loc-wiggins', path: '/roofing-wiggins-ms/', title: 'Roofing Contractor Wiggins, MS', type: 'location', tag: 'Money', city: 'Wiggins' },
  { id: 'loc-pass-christian', path: '/roofing-pass-christian-ms/', title: 'Roofing Contractor Pass Christian, MS', type: 'location', tag: 'Money', city: 'Pass Christian' },
  // ── Supporting
  { id: 'home', path: '/', title: 'Home', type: 'supporting', tag: 'Supporting' },
  { id: 'gutters', path: '/gutters-fascia-soffit/', title: 'Gutters, Fascia & Soffit', type: 'supporting', tag: 'Supporting' },
  { id: 'coating', path: '/roof-cleaning-coating/', title: 'Roof Cleaning, Coating & Sealing', type: 'supporting', tag: 'Supporting' },
  { id: 'insulation', path: '/attic-insulation/', title: 'Attic Insulation', type: 'supporting', tag: 'Supporting' },
  { id: 'blog-claim', path: '/blog/how-to-file-a-roof-insurance-claim-in-mississippi/', title: 'How to File a Roof Insurance Claim in MS', type: 'supporting', tag: 'Research' },
  { id: 'blog-metal-vs-shingle', path: '/blog/metal-vs-shingle-roofs-gulf-coast/', title: 'Metal vs. Shingle on the Gulf Coast', type: 'supporting', tag: 'Research' },
];

/** Mock base organic-lead rate per page per day (before seasonality / storm spikes). */
export const PAGE_LEAD_RATE: Record<string, number> = {
  'storm-inspection': 0.55, 'emergency-tarp': 0.18, 'shingle-replacement': 0.42, 'metal-roofing': 0.28,
  'roof-repair': 0.5, commercial: 0.1, financing: 0.09, 'loc-hattiesburg': 0.38, 'loc-gulfport': 0.33,
  'loc-picayune': 0.27, 'loc-poplarville': 0.2, 'loc-wiggins': 0.24, 'loc-pass-christian': 0.11,
  home: 0.3, gutters: 0.07, coating: 0.05, insulation: 0.03, 'blog-claim': 0.06, 'blog-metal-vs-shingle': 0.03,
};

/** Pages whose demand spikes after storm events. */
export const STORM_SENSITIVE = new Set(['storm-inspection', 'emergency-tarp', 'roof-repair', 'home', 'loc-gulfport', 'loc-pass-christian', 'loc-hattiesburg']);

const F = {
  lp: 'localPack', aio: 'aiOverview', paa: 'paa', fs: 'featuredSnippet',
} as const;

// target = mock rank "today"; trend = positions per 30 days (positive = rank number rising = worse over time looking back… see generators)
export interface KeywordSeed extends Keyword {
  targetRank: number;
  /** positions gained per 30 days recently (positive = improving) */
  momentum: number;
}

export const KEYWORDS: KeywordSeed[] = [
  // Money — location intent
  { id: 'k01', keyword: 'roof repair hattiesburg ms', tag: 'Money', isPriority: true, pageId: 'loc-hattiesburg', city: 'Hattiesburg', volume: 210, features: [F.lp, F.paa], targetRank: 6, momentum: 2 },
  { id: 'k02', keyword: 'roofing contractor hattiesburg', tag: 'Money', isPriority: true, pageId: 'loc-hattiesburg', city: 'Hattiesburg', volume: 320, features: [F.lp, F.aio, F.paa], targetRank: 9, momentum: -2 },
  { id: 'k03', keyword: 'roof replacement hattiesburg', tag: 'Money', isPriority: true, pageId: 'shingle-replacement', city: 'Hattiesburg', volume: 140, features: [F.lp, F.paa], targetRank: 12, momentum: 3 },
  { id: 'k04', keyword: 'roofer gulfport ms', tag: 'Money', isPriority: true, pageId: 'loc-gulfport', city: 'Gulfport', volume: 260, features: [F.lp, F.paa], targetRank: 11, momentum: -3 },
  { id: 'k05', keyword: 'roof repair gulfport', tag: 'Money', isPriority: true, pageId: 'loc-gulfport', city: 'Gulfport', volume: 170, features: [F.lp, F.aio], targetRank: 8, momentum: 1 },
  { id: 'k06', keyword: 'storm damage roof repair gulfport', tag: 'Money', isPriority: true, pageId: 'storm-inspection', city: 'Gulfport', volume: 70, features: [F.lp, F.aio, F.paa], targetRank: 5, momentum: 4 },
  { id: 'k07', keyword: 'roofing company picayune ms', tag: 'Money', isPriority: true, pageId: 'loc-picayune', city: 'Picayune', volume: 110, features: [F.lp], targetRank: 3, momentum: 1 },
  { id: 'k08', keyword: 'roof repair picayune', tag: 'Money', isPriority: true, pageId: 'loc-picayune', city: 'Picayune', volume: 70, features: [F.lp, F.paa], targetRank: 2, momentum: 0 },
  { id: 'k09', keyword: 'roof repair poplarville', tag: 'Money', isPriority: true, pageId: 'loc-poplarville', city: 'Poplarville', volume: 30, features: [F.lp], targetRank: 1, momentum: 1 },
  { id: 'k10', keyword: 'roofers poplarville ms', tag: 'Money', isPriority: true, pageId: 'loc-poplarville', city: 'Poplarville', volume: 20, features: [F.lp], targetRank: 2, momentum: 0 },
  { id: 'k11', keyword: 'roofing wiggins ms', tag: 'Money', isPriority: true, pageId: 'loc-wiggins', city: 'Wiggins', volume: 40, features: [F.lp], targetRank: 1, momentum: 0 },
  { id: 'k12', keyword: 'metal roof wiggins ms', tag: 'Money', isPriority: true, pageId: 'metal-roofing', city: 'Wiggins', volume: 20, features: [F.lp, F.paa], targetRank: 3, momentum: 2 },
  { id: 'k13', keyword: 'roofer pass christian ms', tag: 'Money', isPriority: true, pageId: 'loc-pass-christian', city: 'Pass Christian', volume: 50, features: [F.lp], targetRank: 7, momentum: -1 },
  { id: 'k20', keyword: 'roofing contractor lumberton ms', tag: 'Money', isPriority: true, pageId: 'home', city: 'Lumberton', volume: 20, features: [F.lp], targetRank: 4, momentum: 1 },
  { id: 'k21', keyword: 'roof repair carriere ms', tag: 'Money', isPriority: true, pageId: 'loc-picayune', city: 'Carriere', volume: 20, features: [F.lp], targetRank: 6, momentum: 0 },
  { id: 'k22', keyword: 'roofer kiln ms', tag: 'Money', isPriority: true, pageId: 'home', city: 'Kiln', volume: 20, features: [F.lp], targetRank: 9, momentum: -2 },
  { id: 'k23', keyword: 'roofing perkinston ms', tag: 'Money', isPriority: false, pageId: 'home', city: 'Perkinston', volume: 10, features: [F.lp], targetRank: 5, momentum: 0 },
  { id: 'k24', keyword: 'roof replacement purvis ms', tag: 'Money', isPriority: true, pageId: 'shingle-replacement', city: 'Purvis', volume: 30, features: [F.lp, F.paa], targetRank: 13, momentum: 1 },
  // Money — service intent
  { id: 'k14', keyword: 'roof inspection for insurance claim mississippi', tag: 'Money', isPriority: true, pageId: 'storm-inspection', volume: 90, features: [F.aio, F.paa, F.fs], targetRank: 4, momentum: 2 },
  { id: 'k15', keyword: 'hail damage roof inspection hattiesburg', tag: 'Money', isPriority: true, pageId: 'storm-inspection', city: 'Hattiesburg', volume: 50, features: [F.lp, F.aio], targetRank: 6, momentum: 3 },
  { id: 'k16', keyword: 'emergency roof tarp gulfport', tag: 'Money', isPriority: true, pageId: 'emergency-tarp', city: 'Gulfport', volume: 40, features: [F.lp], targetRank: 5, momentum: 1 },
  { id: 'k17', keyword: 'emergency roof repair hattiesburg', tag: 'Money', isPriority: true, pageId: 'emergency-tarp', city: 'Hattiesburg', volume: 60, features: [F.lp, F.paa], targetRank: 10, momentum: -4 },
  { id: 'k18', keyword: 'metal roof installation hattiesburg', tag: 'Money', isPriority: true, pageId: 'metal-roofing', city: 'Hattiesburg', volume: 90, features: [F.lp, F.aio, F.paa], targetRank: 14, momentum: 2 },
  { id: 'k19', keyword: 'commercial roofing gulfport ms', tag: 'Money', isPriority: true, pageId: 'commercial', city: 'Gulfport', volume: 70, features: [F.lp, F.paa], targetRank: 18, momentum: 1 },
  { id: 'k25', keyword: 'roof financing mississippi', tag: 'Money', isPriority: false, pageId: 'financing', volume: 50, features: [F.aio, F.paa], targetRank: 15, momentum: 0 },
  { id: 'k35', keyword: 'new construction roofing hattiesburg', tag: 'Money', isPriority: false, pageId: 'shingle-replacement', city: 'Hattiesburg', volume: 30, features: [F.lp], targetRank: 19, momentum: 1 },
  { id: 'k36', keyword: 'commercial roof maintenance plan mississippi', tag: 'Money', isPriority: false, pageId: 'commercial', volume: 20, features: [F.aio, F.paa], targetRank: 12, momentum: 2 },
  // Supporting
  { id: 'k26', keyword: 'gutter installation hattiesburg', tag: 'Supporting', isPriority: true, pageId: 'gutters', city: 'Hattiesburg', volume: 90, features: [F.lp], targetRank: 16, momentum: 1 },
  { id: 'k27', keyword: 'commercial roof coating mississippi', tag: 'Supporting', isPriority: false, pageId: 'coating', volume: 30, features: [F.aio, F.paa], targetRank: 11, momentum: 2 },
  { id: 'k28', keyword: 'fascia and soffit repair gulfport', tag: 'Supporting', isPriority: false, pageId: 'gutters', city: 'Gulfport', volume: 30, features: [F.lp], targetRank: 21, momentum: 0 },
  { id: 'k29', keyword: 'attic insulation picayune', tag: 'Supporting', isPriority: false, pageId: 'insulation', city: 'Picayune', volume: 20, features: [F.lp], targetRank: 24, momentum: -1 },
  // Research (AEO / question intent)
  { id: 'k30', keyword: 'how to file a roof insurance claim in mississippi', tag: 'Research', isPriority: true, pageId: 'blog-claim', volume: 90, features: [F.aio, F.paa, F.fs], targetRank: 7, momentum: 3 },
  { id: 'k31', keyword: 'does homeowners insurance cover roof leaks mississippi', tag: 'Research', isPriority: true, pageId: 'blog-claim', volume: 50, features: [F.aio, F.paa], targetRank: 9, momentum: 1 },
  { id: 'k32', keyword: 'metal roof vs shingles hurricane', tag: 'Research', isPriority: false, pageId: 'blog-metal-vs-shingle', volume: 170, features: [F.aio, F.paa, F.fs], targetRank: 22, momentum: 2 },
  { id: 'k33', keyword: 'how much does a new roof cost in mississippi', tag: 'Research', isPriority: true, pageId: 'shingle-replacement', volume: 210, features: [F.aio, F.paa, F.fs], targetRank: 17, momentum: 1 },
  { id: 'k34', keyword: 'best roofing material for gulf coast humidity', tag: 'Research', isPriority: false, pageId: 'blog-metal-vs-shingle', volume: 40, features: [F.aio, F.paa], targetRank: 13, momentum: 0 },
];

export const COMPETITORS: Competitor[] = [
  { domain: 'southeastroofing.llc', name: 'Southeast Roofing', isPrimaryBenchmark: true, isOptional: false, focus: 'Primary benchmark — residential & storm' },
  { domain: 'watkinsconstructioninc.com', name: 'Watkins Construction', isPrimaryBenchmark: false, isOptional: false, focus: 'Residential & commercial' },
  { domain: 'expertroofing.us', name: 'Expert Roofing', isPrimaryBenchmark: false, isOptional: false, focus: 'Residential roofing' },
  { domain: 'strengthroofingandsiding.com', name: 'Strength Roofing & Siding', isPrimaryBenchmark: false, isOptional: false, focus: 'Roofing & siding' },
  { domain: 'strongroofs.com', name: 'Strong Roofs', isPrimaryBenchmark: false, isOptional: true, focus: 'Gulf Coast storm / replacement specialist (optional 5th)' },
];

/** Cities in the service area without a dedicated location page (mock site structure). */
export const CITIES_WITHOUT_PAGE = ['Lumberton', 'Carriere', 'Kiln', 'Perkinston', 'Purvis'];
