/**
 * Deterministic mock time-series generators.
 * Seeded PRNG so numbers are stable between reloads (and between the KPI card
 * and the table that should agree with it). Generated once, lazily.
 *
 * Day index convention: 0 = today, 1 = yesterday … HISTORY_DAYS-1.
 */
import { AI_ENGINES, type AiEngine, type SerpFeature } from '../types';
import { COMPETITORS, KEYWORDS, PAGES, PAGE_LEAD_RATE, STORM_SENSITIVE } from './seed';
import { dateForDaysAgo } from '../dates';

export const HISTORY_DAYS = 730;

// ───────────── PRNG ─────────────
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function poisson(lambda: number, r: () => number): number {
  if (lambda <= 0) return 0;
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= r();
  } while (p > L && k < 50);
  return k - 1;
}

// ───────────── Demand modifiers ─────────────
/** Mock roofing seasonality by month (Jan..Dec): spring + hurricane-season peaks, winter trough. */
const SEASON = [0.7, 0.8, 1.0, 1.15, 1.2, 1.15, 1.05, 1.1, 1.15, 1.05, 0.9, 0.75];

/** Simulated storm days (days-ago indices). Not real weather events. */
const STORM_DAYS: number[] = (() => {
  const r = rng('storms');
  const days: number[] = [12];
  while (days.length < 8) days.push(Math.floor(r() * (HISTORY_DAYS - 20)) + 20);
  return days;
})();

function stormFactor(i: number): number {
  let f = 1;
  for (const s of STORM_DAYS) {
    const k = s - i; // days since storm (storm is older => larger index)
    if (k >= 0 && k < 14) f += 2.4 * Math.exp(-k / 3);
  }
  return f;
}
/** Organic growth: today's baseline is ~30% higher than a year ago. */
const growth = (i: number) => Math.max(0.55, 1 - 0.3 * (i / 365));

// ───────────── Leads / sessions / conversions per page per day ─────────────
export interface PageDay {
  leads: number;
  calls: number;
  forms: number;
  sessions: number;
  conversions: number;
}
const CONV_RATE: Record<string, number> = { service: 0.045, location: 0.055, supporting: 0.009 };

let _pageDays: Record<string, PageDay[]> | null = null;
export function pageDays(): Record<string, PageDay[]> {
  if (_pageDays) return _pageDays;
  const out: Record<string, PageDay[]> = {};
  for (const p of PAGES) {
    const r = rng(`leads:${p.id}`);
    const arr: PageDay[] = [];
    const cr = CONV_RATE[p.type];
    for (let i = 0; i < HISTORY_DAYS; i++) {
      const month = Number(dateForDaysAgo(i).slice(5, 7)) - 1;
      let lambda = PAGE_LEAD_RATE[p.id] * SEASON[month] * growth(i);
      if (STORM_SENSITIVE.has(p.id)) lambda *= stormFactor(i);
      // Scenario: Gulfport location page is losing leads over the last ~4 weeks (ties to rank drop)
      if (p.id === 'loc-gulfport' && i < 28) lambda *= 0.45;
      const leads = poisson(lambda, r);
      let calls = 0;
      for (let k = 0; k < leads; k++) if (r() < 0.62) calls++;
      const sessions = Math.round((lambda / cr) * (0.8 + 0.4 * r()));
      const conversions = leads + poisson(lambda * 0.85, r);
      arr.push({ leads, calls, forms: leads - calls, sessions, conversions });
    }
    out[p.id] = arr;
  }
  return (_pageDays = out);
}

// ───────────── Rank history per keyword ─────────────
/** Scripted rank shocks: [days ago the shock happened, positions lost (+) or gained (-)] */
const SHOCKS: Record<string, [number, number][]> = {
  k04: [[5, 4]],
  k17: [[3, 3]],
  k06: [[10, -3]],
  k02: [[20, 2]],
  k18: [[6, -2]],
};

let _ranks: Record<string, (number | null)[]> | null = null;
export function rankHistory(): Record<string, (number | null)[]> {
  if (_ranks) return _ranks;
  const out: Record<string, (number | null)[]> = {};
  for (const k of KEYWORDS) {
    const r = rng(`rank:${k.id}`);
    const ph1 = r() * 6.28;
    const ph2 = r() * 6.28;
    const amp = Math.min(1, k.targetRank / 6);
    const arr: (number | null)[] = [];
    for (let i = 0; i < HISTORY_DAYS; i++) {
      let v = k.targetRank + k.momentum * (i / 30) * (i < 120 ? 1 : 120 / Math.max(i, 1));
      v += amp * (1.1 * Math.sin(i / 5 + ph1) + 0.8 * Math.sin(i / 13 + ph2)) + amp * (r() - 0.5);
      for (const [daysAgo, delta] of SHOCKS[k.id] ?? []) if (i >= daysAgo) v -= delta;
      const rounded = Math.round(v);
      arr.push(rounded > 100 ? null : Math.max(1, rounded));
    }
    out[k.id] = arr;
  }
  return (_ranks = out);
}

// ───────────── SERP feature ownership per keyword+feature ─────────────
export interface FeatureSeries {
  owned: boolean[]; // index = days ago
  /** competitor holding it on days we don't (for loss attribution) */
  holder: (string | null)[];
}
function ownershipTarget(feature: SerpFeature, rank: number): number {
  const base = Math.max(0.05, 1 - rank / 14);
  switch (feature) {
    case 'localPack': return Math.min(0.92, base + 0.15);
    case 'aiOverview': return Math.min(0.85, base * 0.8);
    case 'paa': return Math.min(0.8, base * 0.7);
    case 'featuredSnippet': return rank <= 5 ? 0.55 : 0.12;
  }
}
const COMPETITOR_WEIGHTS: [string, number][] = [
  ['southeastroofing.llc', 0.36], ['watkinsconstructioninc.com', 0.2], ['expertroofing.us', 0.18],
  ['strengthroofingandsiding.com', 0.14], ['strongroofs.com', 0.12],
];
function pickCompetitor(r: () => number): string {
  let x = r();
  for (const [d, w] of COMPETITOR_WEIGHTS) {
    if ((x -= w) <= 0) return d;
  }
  return COMPETITORS[0].domain;
}

let _features: Record<string, FeatureSeries> | null = null;
export function featureSeries(): Record<string, FeatureSeries> {
  if (_features) return _features;
  const out: Record<string, FeatureSeries> = {};
  for (const k of KEYWORDS) {
    for (const f of k.features) {
      const r = rng(`feat:${k.id}:${f}`);
      const target = ownershipTarget(f, k.targetRank);
      const a = 0.035 * target; // off -> on
      const b = 0.035 * (1 - target); // on -> off
      const owned: boolean[] = new Array(HISTORY_DAYS);
      const holder: (string | null)[] = new Array(HISTORY_DAYS);
      // walk forward in time: oldest -> today
      let state = r() < target;
      let comp = pickCompetitor(r);
      for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
        if (state && r() < b) { state = false; comp = pickCompetitor(r); }
        else if (!state && r() < a) state = true;
        owned[i] = state;
        holder[i] = state ? null : comp;
      }
      out[`${k.id}:${f}`] = { owned, holder };
    }
  }
  // Scripted scenario: Local Pack for "roofer gulfport ms" lost to the primary benchmark 6 days ago
  const s = out['k04:localPack'];
  for (let i = 0; i < HISTORY_DAYS; i++) {
    if (i < 6) { s.owned[i] = false; s.holder[i] = 'southeastroofing.llc'; }
    else if (i < 60) { s.owned[i] = true; s.holder[i] = null; }
  }
  return (_features = out);
}

// ───────────── AI citations per keyword+engine per day ─────────────
const ENGINE_BASE: Record<Exclude<AiEngine, 'googleAio'>, number> = { chatgpt: 0.3, perplexity: 0.38, gemini: 0.2 };

let _ai: Record<string, Record<AiEngine, boolean[]>> | null = null;
export function aiCitations(): Record<string, Record<AiEngine, boolean[]>> {
  if (_ai) return _ai;
  const feats = featureSeries();
  const ranks = rankHistory();
  const out: Record<string, Record<AiEngine, boolean[]>> = {};
  for (const k of KEYWORDS) {
    const rec = {} as Record<AiEngine, boolean[]>;
    for (const e of AI_ENGINES) {
      const r = rng(`ai:${k.id}:${e}`);
      const arr: boolean[] = new Array(HISTORY_DAYS);
      for (let i = 0; i < HISTORY_DAYS; i++) {
        if (e === 'googleAio') {
          arr[i] = k.features.includes('aiOverview') ? feats[`${k.id}:aiOverview`].owned[i] : false;
          continue;
        }
        const rank = ranks[k.id][i] ?? 100;
        const kwFactor = Math.max(0.12, 1 - rank / 25) * (k.tag === 'Research' ? 1.25 : 1);
        const aiGrowth = Math.max(0.35, 1 - 0.55 * (i / 365));
        arr[i] = r() < ENGINE_BASE[e] * kwFactor * aiGrowth;
      }
      rec[e] = arr;
    }
    out[k.id] = rec;
  }
  return (_ai = out);
}

/** Keywords tracked as AI prompts: every keyword is checked in LLM engines; AIO only where it appears. */
export const AI_TRACKED_KEYWORDS = KEYWORDS.map((k) => k.id);
