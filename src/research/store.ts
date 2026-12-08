/**
 * Keyword Research storage. Production uses Supabase (tables in supabase/migrations).
 * LocalTestStore exists only for automated UI tests (VITE_KEYWORD_STORE=local) and
 * is labelled on screen; it never pretends to be Supabase.
 */
import { supabase, useLocalTestStore } from './supabaseClient';
import type { KeywordMetric, Location, NewKeyword, ResearchKeyword, TargetPage, VolumeReading } from './types';

export interface AddResult { added: ResearchKeyword[]; skipped: string[] }

export interface KeywordStore {
  kind: 'supabase' | 'local-test';
  listPages(): Promise<TargetPage[]>;
  addPage(name: string): Promise<TargetPage>;
  listKeywords(): Promise<ResearchKeyword[]>;
  addKeywords(rows: NewKeyword[]): Promise<AddResult>;
  updateKeyword(id: string, patch: Partial<Pick<ResearchKeyword, 'target_page_id' | 'status' | 'is_primary' | 'notes'>>): Promise<void>;
  deleteKeyword(id: string): Promise<void>;
  /** newest reading per keyword for one location */
  latestMetrics(locationCode: number): Promise<KeywordMetric[]>;
  saveMetrics(readings: VolumeReading[], keywords: ResearchKeyword[], location: Location, fetchedAt: string): Promise<number>;
}

export const normalizeKeyword = (k: string) => k.trim().replace(/\s+/g, ' ').toLowerCase();

function metricRows(readings: VolumeReading[], keywords: ResearchKeyword[], location: Location, fetchedAt: string) {
  const byText = new Map(keywords.map((k) => [normalizeKeyword(k.keyword), k.id]));
  return readings.flatMap((r) => {
    const keyword_id = byText.get(normalizeKeyword(r.keyword));
    if (!keyword_id) return [];
    return [{
      keyword_id,
      provider: 'dataforseo_google_ads' as const,
      location_code: location.location_code,
      location_name: location.location_name,
      language_code: 'en',
      search_volume: r.search_volume,
      competition: r.competition,
      competition_index: r.competition_index,
      cpc: r.cpc,
      low_top_of_page_bid: r.low_top_of_page_bid,
      high_top_of_page_bid: r.high_top_of_page_bid,
      monthly_searches: r.monthly_searches,
      fetched_at: fetchedAt,
    }];
  });
}

function dedupe(rows: NewKeyword[], existing: Set<string>) {
  const seen = new Set(existing);
  const fresh: NewKeyword[] = [];
  const skipped: string[] = [];
  for (const r of rows) {
    const k = normalizeKeyword(r.keyword);
    if (!k) continue;
    if (k.length > 80) { skipped.push(k); continue; }
    if (seen.has(k)) { skipped.push(k); continue; }
    seen.add(k);
    fresh.push({ ...r, keyword: k });
  }
  return { fresh, skipped };
}

// ───────────────────────── Supabase ─────────────────────────

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

function supabaseStore(): KeywordStore {
  const db = supabase!;
  return {
    kind: 'supabase',
    async listPages() {
      return must(await db.from('target_pages').select('*').order('sort_order').order('name'));
    },
    async addPage(name) {
      const pages = must(await db.from('target_pages').select('sort_order').order('sort_order', { ascending: false }).limit(1));
      const next = ((pages as { sort_order: number }[])[0]?.sort_order ?? 0) + 1;
      return must(await db.from('target_pages').insert({ name: name.trim(), sort_order: next }).select().single());
    },
    async listKeywords() {
      return must(await db.from('research_keywords').select('*').order('created_at'));
    },
    async addKeywords(rows) {
      const existing = must(await db.from('research_keywords').select('keyword')) as { keyword: string }[];
      const { fresh, skipped } = dedupe(rows, new Set(existing.map((e) => normalizeKeyword(e.keyword))));
      if (fresh.length === 0) return { added: [], skipped };
      const added = must(await db.from('research_keywords').insert(fresh).select());
      return { added, skipped };
    },
    async updateKeyword(id, patch) {
      must(await db.from('research_keywords').update(patch).eq('id', id).select('id'));
    },
    async deleteKeyword(id) {
      must(await db.from('research_keywords').delete().eq('id', id).select('id'));
    },
    async latestMetrics(locationCode) {
      return must(await db.from('keyword_metrics_latest').select('*').eq('location_code', locationCode));
    },
    async saveMetrics(readings, keywords, location, fetchedAt) {
      const rows = metricRows(readings, keywords, location, fetchedAt);
      if (rows.length === 0) return 0;
      must(await db.from('keyword_metrics').insert(rows).select('id'));
      return rows.length;
    },
  };
}

// ───────────────────────── Local test store ─────────────────────────

const LS_KEY = 'frontline-keyword-research-test-store';
interface LocalData { pages: TargetPage[]; keywords: ResearchKeyword[]; metrics: KeywordMetric[] }

/** Same six planned pages the Supabase migration inserts. */
const DEFAULT_PAGES = [
  'Roof Inspection', 'Chimney Repair', 'Siding',
  'Gulfport Metal Roofing Services', 'Hattiesburg Metal Roofing Services', 'Picayune Metal Roofing Services',
];

function localStore(): KeywordStore {
  const load = (): LocalData => {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
    return {
      pages: DEFAULT_PAGES.map((name, i) => ({ id: crypto.randomUUID(), name, service: null, city: null, status: 'planned', sort_order: i + 1 })),
      keywords: [],
      metrics: [],
    };
  };
  const save = (d: LocalData) => localStorage.setItem(LS_KEY, JSON.stringify(d));
  return {
    kind: 'local-test',
    async listPages() { const d = load(); save(d); return [...d.pages].sort((a, b) => a.sort_order - b.sort_order); },
    async addPage(name) {
      const d = load();
      if (d.pages.some((p) => p.name.toLowerCase() === name.trim().toLowerCase())) throw new Error('A page with that name already exists');
      const page: TargetPage = { id: crypto.randomUUID(), name: name.trim(), service: null, city: null, status: 'planned', sort_order: d.pages.length + 1 };
      d.pages.push(page); save(d); return page;
    },
    async listKeywords() { return load().keywords; },
    async addKeywords(rows) {
      const d = load();
      const { fresh, skipped } = dedupe(rows, new Set(d.keywords.map((k) => k.keyword)));
      const now = new Date().toISOString();
      const added: ResearchKeyword[] = fresh.map((r) => ({
        id: crypto.randomUUID(), keyword: r.keyword, target_page_id: r.target_page_id, status: r.status ?? 'idea',
        is_primary: false, source: r.source, notes: r.notes ?? null, created_at: now, updated_at: now,
      }));
      d.keywords.push(...added); save(d);
      return { added, skipped };
    },
    async updateKeyword(id, patch) {
      const d = load();
      d.keywords = d.keywords.map((k) => (k.id === id ? { ...k, ...patch, updated_at: new Date().toISOString() } : k));
      save(d);
    },
    async deleteKeyword(id) {
      const d = load();
      d.keywords = d.keywords.filter((k) => k.id !== id);
      d.metrics = d.metrics.filter((m) => m.keyword_id !== id);
      save(d);
    },
    async latestMetrics(locationCode) {
      const latest = new Map<string, KeywordMetric>();
      for (const m of load().metrics) {
        if (m.location_code !== locationCode) continue;
        const cur = latest.get(m.keyword_id);
        if (!cur || cur.fetched_at < m.fetched_at) latest.set(m.keyword_id, m);
      }
      return [...latest.values()];
    },
    async saveMetrics(readings, keywords, location, fetchedAt) {
      const d = load();
      const rows = metricRows(readings, keywords, location, fetchedAt).map((r) => ({ ...r, id: crypto.randomUUID() }));
      d.metrics.push(...rows); save(d);
      return rows.length;
    },
  };
}

export const store: KeywordStore | null = useLocalTestStore ? localStore() : supabase ? supabaseStore() : null;
