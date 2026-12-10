import { SourceTag } from '../components/ui/SourceTag';
import type { DataSource } from '../data/sources';
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Database, Download, KeyRound, LogOut, Plus, RefreshCw, Search, Star, Trash2, TriangleAlert } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { InfoBadge } from '../components/ui/Widget';
import { SortHeader, useSortToggle, fmtInt, type SortDir } from '../components/ui/bits';
import { store } from '../research/store';
import { dataForSeo } from '../research/dataforseo';
import { searchConsole, type GscReport } from '../research/searchConsole';
import { useAuth } from '../research/useAuth';
import { STARTER_KEYWORDS, starterRows } from '../research/starterKeywords';
import {
  KEYWORD_STATUSES, SOURCE_LABEL, STATUS_LABEL, US_LOCATION,
  type KeywordMetric, type KeywordStatus, type NewKeyword, type Location, type ResearchKeyword, type TargetPage, type VolumeReading,
} from '../research/types';

const UNASSIGNED = '__unassigned';
const LOCATION_KEY = 'frontline-keyword-location';

// ───────────────────────── Shared bits ─────────────────────────

function Card({ title, info, subtitle, source, actions, children }: { title: string; info?: string; subtitle?: ReactNode; source?: DataSource; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col border-t-[3px] border-gold bg-white shadow-[0_1px_2px_rgba(13,28,43,0.08)]">
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-4">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-display text-[18px] text-navy">{title}{info && <InfoBadge text={info} />}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>}
          {source && <div className="mt-1.5"><SourceTag source={source} /></div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className="px-5 pb-5">{children}</div>
    </section>
  );
}

function Button({ children, variant = 'primary', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' }) {
  const cls = variant === 'primary'
    ? 'bg-navy text-white hover:bg-navy-panel disabled:bg-zinc-400'
    : 'border border-zinc-300 bg-white text-navy hover:border-navy disabled:text-zinc-400';
  return (
    <button {...rest} className={`inline-flex h-9 items-center gap-1.5 px-3 font-display text-[11px] uppercase tracking-[0.1em] disabled:cursor-not-allowed ${cls} ${rest.className ?? ''}`}>
      {children}
    </button>
  );
}

function Notice({ tone, children }: { tone: 'info' | 'error' | 'ok'; children: ReactNode }) {
  const cls = tone === 'error' ? 'border-red-200 bg-red-50 text-bad' : tone === 'ok' ? 'border-green-200 bg-green-50 text-good' : 'border-zinc-300 bg-zinc-50 text-zinc-700';
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`border px-3 py-2 text-sm ${cls}`}>{children}</div>;
}

const inputCls = 'h-9 border border-zinc-300 bg-white px-2.5 text-sm text-navy focus:border-navy focus:outline-none';
const fmtMoney = (n: number | null) => (n == null ? '—' : `$${n.toFixed(2)}`);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function VolumeCell({ m }: { m: KeywordMetric | VolumeReading | undefined }) {
  if (!m) return <span className="text-xs text-zinc-400" title="No Google Ads lookup has been run for this keyword and location yet.">Not checked</span>;
  const meta = 'fetched_at' in m ? `Google Ads via DataForSEO · ${m.location_name} · ${fmtDate(m.fetched_at)}` : 'Google Ads via DataForSEO';
  if (m.search_volume == null) return <span className="text-xs text-zinc-500" title={`${meta}. Google Ads returned no volume for this keyword.`}>No data</span>;
  return <span className="tabular font-medium text-navy" title={`${meta}. Average monthly searches over the last 12 months.`}>{fmtInt(m.search_volume)}</span>;
}

// ───────────────────────── Setup + sign-in ─────────────────────────

function SetupNeeded() {
  return (
    <Card title="Connect Supabase to start saving keywords" subtitle="The workspace saves everything to your Supabase project, so it needs two settings first.">
      <ol className="list-decimal space-y-1.5 pl-5 text-sm text-zinc-700">
        <li>Create a Supabase project, then run <code className="bg-zinc-100 px-1">supabase/migrations/20261207000000_keyword_research.sql</code> in its SQL editor.</li>
        <li>Copy <code className="bg-zinc-100 px-1">.env.example</code> to <code className="bg-zinc-100 px-1">.env.local</code> and fill in <code className="bg-zinc-100 px-1">VITE_SUPABASE_URL</code> and <code className="bg-zinc-100 px-1">VITE_SUPABASE_ANON_KEY</code>.</li>
        <li>In Supabase Authentication, add your user and turn off public sign-ups.</li>
        <li>For volumes, deploy the <code className="bg-zinc-100 px-1">dataforseo</code> function and set your DataForSEO login as Supabase secrets. The README has the commands.</li>
      </ol>
    </Card>
  );
}

function SignIn({ onSignIn }: { onSignIn: (email: string, password: string) => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null);
    try { await onSignIn(email, password); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  return (
    <Card title="Sign in" subtitle="Your keyword research is private. Sign in with the user you created in Supabase.">
      <form onSubmit={submit} className="flex max-w-sm flex-col gap-2.5">
        <label className="text-xs text-zinc-600">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} mt-1 w-full`} autoComplete="username" /></label>
        <label className="text-xs text-zinc-600">Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} mt-1 w-full`} autoComplete="current-password" /></label>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
    </Card>
  );
}

// ───────────────────────── Page ─────────────────────────

export function KeywordResearch() {
  const auth = useAuth();
  if (!store) return <Shell><SetupNeeded /></Shell>;
  if (!auth.ready) return <Shell><p className="text-sm text-zinc-500">Loading…</p></Shell>;
  if (!auth.signedIn) return <Shell><SignIn onSignIn={auth.signIn} /></Shell>;
  return <Workspace email={auth.email} onSignOut={auth.needsAuth ? auth.signOut : undefined} />;
}

function Shell({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      <PageHeader section="Keywords" title="Keyword Research" right={right} />
      {children}
    </div>
  );
}

function Workspace({ email, onSignOut }: { email: string | null; onSignOut?: () => void }) {
  const s = store!;
  const [pages, setPages] = useState<TargetPage[]>([]);
  const [keywords, setKeywords] = useState<ResearchKeyword[]>([]);
  const [metrics, setMetrics] = useState<KeywordMetric[]>([]);
  const [locations, setLocations] = useState<Location[]>([US_LOCATION]);
  const [location, setLocation] = useState<Location>(() => {
    try { return JSON.parse(localStorage.getItem(LOCATION_KEY) ?? '') as Location; } catch { return US_LOCATION; }
  });
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState<{ tone: 'ok' | 'error' | 'info'; text: string } | null>(null);

  const reload = useCallback(async () => {
    setLoadError(null);
    try {
      const [p, k, m] = await Promise.all([s.listPages(), s.listKeywords(), s.latestMetrics(location.location_code)]);
      setPages(p); setKeywords(k); setMetrics(m);
    } catch (e) { setLoadError((e as Error).message); } finally { setLoading(false); }
  }, [s, location.location_code]);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { localStorage.setItem(LOCATION_KEY, JSON.stringify(location)); }, [location]);
  useEffect(() => {
    if (!dataForSeo.available) return;
    dataForSeo.locations().then(
      ({ locations: l }) => { if (l.length) setLocations([US_LOCATION, ...l.filter((x) => x.location_code !== US_LOCATION.location_code)]); },
      () => { /* keep United States only; errors surface when a lookup runs */ },
    );
  }, []);

  const metricByKeyword = useMemo(() => new Map(metrics.map((m) => [m.keyword_id, m])), [metrics]);
  const say = (tone: 'ok' | 'error' | 'info', text: string) => setFlash({ tone, text });

  const refreshVolumes = async (only?: ResearchKeyword[]) => {
    const list = (only ?? keywords).filter((k) => k.status !== 'rejected');
    if (list.length === 0) return say('info', 'There are no keywords to check yet.');
    try {
      say('info', `Checking ${list.length} keyword${list.length === 1 ? '' : 's'} with Google Ads (${location.location_name})…`);
      const res = await dataForSeo.volumes(list.map((k) => k.keyword), location);
      const saved = await s.saveMetrics(res.metrics, list, location, res.fetched_at);
      await reload();
      say('ok', `Saved volumes for ${saved} keyword${saved === 1 ? '' : 's'} (${location.location_name}). DataForSEO charged $${res.cost.toFixed(4)} for this request.`);
    } catch (e) { say('error', `Volume lookup failed: ${(e as Error).message}`); }
  };

  const starterMissing = useMemo(() => {
    const have = new Set(keywords.map((k) => k.keyword));
    return STARTER_KEYWORDS.filter((k) => !have.has(k)).length;
  }, [keywords]);

  const header = (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-xs text-zinc-600">
        <span className="label-caps block text-zinc-500">Search volume location</span>
        <select aria-label="Search volume location" className={`${inputCls} mt-1 min-w-56`} value={location.location_code}
          onChange={(e) => setLocation(locations.find((l) => l.location_code === Number(e.target.value)) ?? US_LOCATION)}>
          {locations.map((l) => <option key={l.location_code} value={l.location_code}>{l.location_name.replace(/,United States$/, '')}{l.location_type && l.location_type !== 'Country' ? ` (${l.location_type})` : ''}</option>)}
        </select>
      </label>
      <Button onClick={() => refreshVolumes()} disabled={!dataForSeo.available || keywords.length === 0} title={dataForSeo.available ? 'One paid DataForSEO request for all saved keywords' : 'Connect Supabase and DataForSEO first'}>
        <RefreshCw className="h-3.5 w-3.5" /> Refresh volumes
      </Button>
      {onSignOut && <Button variant="ghost" onClick={onSignOut} title={email ?? undefined}><LogOut className="h-3.5 w-3.5" /> Sign out</Button>}
    </div>
  );

  return (
    <Shell right={header}>
      {s.kind === 'local-test' && (
        <Notice tone="info"><Database className="mr-1 inline h-4 w-4" /> Test mode: keywords are kept in this browser only, not in Supabase.</Notice>
      )}
      <p className="text-xs text-zinc-500">
        Search volumes are Google Ads average monthly searches, pulled through DataForSEO and stored with the date and location they were measured for.
        “Not checked” means no lookup has been run yet. Nothing here is estimated.
      </p>
      {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}
      {loadError && <Notice tone="error">Couldn’t load your keywords: {loadError} <button className="underline" onClick={reload}>Retry</button></Notice>}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AddKeywords pages={pages} starterMissing={starterMissing}
          onAdd={async (rows, label) => {
            try {
              const { added, skipped } = await s.addKeywords(rows);
              await reload();
              say(added.length ? 'ok' : 'info', `${label}: saved ${added.length}${skipped.length ? `, skipped ${skipped.length} already saved or too long` : ''}.`);
              return true;
            } catch (e) { say('error', `Couldn’t save: ${(e as Error).message}`); return false; }
          }}
          onAddPage={async (name) => {
            try { await s.addPage(name); await reload(); say('ok', `Added page “${name}”.`); } catch (e) { say('error', (e as Error).message); }
          }}
        />
        <FindIdeas pages={pages} location={location} savedKeywords={keywords}
          onSave={async (readings, pageId, fetchedAt) => {
            try {
              const { added, skipped } = await s.addKeywords(readings.map((r) => ({ keyword: r.keyword, target_page_id: pageId, source: 'dataforseo_suggestion' })));
              // the suggestion already carries a Google Ads reading, so store it too
              if (added.length) await s.saveMetrics(readings, added, location, fetchedAt);
              await reload();
              say('ok', `Saved ${added.length} idea${added.length === 1 ? '' : 's'}${skipped.length ? `, skipped ${skipped.length} already saved` : ''}.`);
            } catch (e) { say('error', `Couldn’t save ideas: ${(e as Error).message}`); }
          }}
          onError={(t) => say('error', t)}
        />
      </div>

      <SavedKeywords loading={loading} pages={pages} keywords={keywords} metricByKeyword={metricByKeyword} location={location}
        onUpdate={async (id, patch) => {
          setKeywords((ks) => ks.map((k) => (k.id === id ? { ...k, ...patch } : k)));
          try { await s.updateKeyword(id, patch); } catch (e) { say('error', `Couldn’t update: ${(e as Error).message}`); reload(); }
        }}
        onDelete={async (k) => {
          try { await s.deleteKeyword(k.id); await reload(); say('ok', `Removed “${k.keyword}”.`); } catch (e) { say('error', `Couldn’t remove: ${(e as Error).message}`); }
        }}
        onRefresh={(ks) => refreshVolumes(ks)}
      />

      <SearchConsoleReport saved={new Set(keywords.map((k) => k.keyword.toLowerCase()))} />
    </Shell>
  );
}

// ───────────────────────── Add keywords ─────────────────────────

function PageSelect({ pages, value, onChange, label, allowNone = true, className = '' }: {
  pages: TargetPage[]; value: string | null; onChange: (v: string | null) => void; label: string; allowNone?: boolean; className?: string;
}) {
  return (
    <select aria-label={label} className={`${inputCls} ${className}`} value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
      {allowNone && <option value="">No page yet</option>}
      {pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}

function AddKeywords({ pages, starterMissing, onAdd, onAddPage }: {
  pages: TargetPage[]; starterMissing: number;
  onAdd: (rows: NewKeyword[], label: string) => Promise<boolean>;
  onAddPage: (name: string) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [pageId, setPageId] = useState<string | null>(null);
  const [newPage, setNewPage] = useState('');
  const lines = text.split(/\n|,/).map((l) => l.trim()).filter(Boolean);

  return (
    <Card title="Add keywords" info="Type or paste keywords, one per line. They save to Supabase with no volume until you run a Google Ads lookup."
      subtitle="Save your own keyword ideas and assign them to a planned page.">
      <div className="space-y-3">
        <textarea aria-label="Keywords to add" rows={5} value={text} onChange={(e) => setText(e.target.value)}
          placeholder={'chimney repair hattiesburg ms\nmetal roofing gulfport ms'}
          className="w-full border border-zinc-300 p-2.5 text-sm text-navy focus:border-navy focus:outline-none" />
        <div className="flex flex-wrap items-center gap-2">
          <PageSelect pages={pages} value={pageId} onChange={setPageId} label="Page for new keywords" className="min-w-64" />
          <Button disabled={lines.length === 0}
            onClick={async () => { if (await onAdd(lines.map((keyword) => ({ keyword, target_page_id: pageId, source: 'manual' })), 'Added keywords')) setText(''); }}>
            <Plus className="h-3.5 w-3.5" /> Save {lines.length || ''} keyword{lines.length === 1 ? '' : 's'}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-3">
          <input aria-label="New page name" className={`${inputCls} min-w-64`} placeholder="New page name, e.g. Gutter Installation" value={newPage} onChange={(e) => setNewPage(e.target.value)} />
          <Button variant="ghost" disabled={!newPage.trim()} onClick={async () => { await onAddPage(newPage); setNewPage(''); }}><Plus className="h-3.5 w-3.5" /> Add page</Button>
        </div>
        {starterMissing > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-50 px-3 py-2.5 text-xs text-zinc-600">
            <span>Bring in the {STARTER_KEYWORDS.length} starter keywords from the dashboard ({starterMissing} not saved yet). Only the words are copied; their sample numbers are not.</span>
            <Button variant="ghost" onClick={() => onAdd(starterRows(), 'Starter keywords')}><Download className="h-3.5 w-3.5" /> Import starter list</Button>
          </div>
        )}
      </div>
    </Card>
  );
}

// ───────────────────────── Find ideas (DataForSEO) ─────────────────────────

function FindIdeas({ pages, location, savedKeywords, onSave, onError }: {
  pages: TargetPage[]; location: Location; savedKeywords: ResearchKeyword[];
  onSave: (r: VolumeReading[], pageId: string | null, fetchedAt: string) => Promise<void>; onError: (t: string) => void;
}) {
  const [seeds, setSeeds] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ rows: VolumeReading[]; fetchedAt: string; cost: number; loc: Location } | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [pageId, setPageId] = useState<string | null>(null);
  const saved = useMemo(() => new Set(savedKeywords.map((k) => k.keyword)), [savedKeywords]);
  const seedList = seeds.split(/\n|,/).map((l) => l.trim()).filter(Boolean);

  const run = async (e: FormEvent) => {
    e.preventDefault();
    if (seedList.length > 20) return onError('Use 20 seed keywords or fewer per search.');
    setBusy(true);
    try {
      const res = await dataForSeo.suggestions(seedList, location);
      setResult({ rows: res.metrics, fetchedAt: res.fetched_at, cost: res.cost, loc: location });
      setPicked(new Set());
    } catch (err) { onError(`Keyword ideas failed: ${(err as Error).message}`); } finally { setBusy(false); }
  };

  return (
    <Card title="Find related keywords" source="google-ads" info="Uses Google Ads keyword ideas through DataForSEO. Each search is one paid request, whatever the number of results."
      subtitle={<>Enter a few starting phrases. Results come from Google Ads for <strong>{location.location_name}</strong>.</>}>
      {!dataForSeo.available ? (
        <Notice tone="info">Connect Supabase and the DataForSEO function to search for ideas. Saving keywords works without it.</Notice>
      ) : (
        <form onSubmit={run} className="flex flex-wrap items-center gap-2">
          <input aria-label="Seed keywords" className={`${inputCls} min-w-0 flex-1`} placeholder="e.g. chimney repair, siding contractor" value={seeds} onChange={(e) => setSeeds(e.target.value)} />
          <Button type="submit" disabled={busy || seedList.length === 0}><Search className="h-3.5 w-3.5" /> {busy ? 'Searching…' : 'Get ideas'}</Button>
        </form>
      )}
      {result && (
        <div className="mt-3">
          <p className="mb-2 text-xs text-zinc-500">
            {result.rows.length} ideas · {result.loc.location_name} · {fmtDate(result.fetchedAt)} · cost ${result.cost.toFixed(4)}
          </p>
          {result.rows.length === 0 ? <p className="text-sm text-zinc-600">Google Ads returned no ideas for these phrases. Try broader wording.</p> : (
            <>
              <div className="relative max-h-80 overflow-auto border border-zinc-200">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white text-xs">
                    <tr className="border-b border-zinc-300 text-left text-navy">
                      <th className="w-8 px-2 py-2"><span className="sr-only">Select</span></th>
                      <th className="px-2 py-2">Keyword</th>
                      <th className="px-2 py-2 text-right">Monthly searches</th>
                      <th className="px-2 py-2 text-right" title="Google Ads advertiser competition, not organic difficulty">Ads competition</th>
                      <th className="px-2 py-2 text-right">CPC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((r, i) => {
                      const isSaved = saved.has(r.keyword);
                      return (
                        <tr key={r.keyword} className={i % 2 ? 'bg-zinc-50' : ''}>
                          <td className="px-2 py-1.5">
                            <input type="checkbox" aria-label={`Select ${r.keyword}`} disabled={isSaved} checked={picked.has(r.keyword)}
                              onChange={(e) => setPicked((p) => { const n = new Set(p); if (e.target.checked) n.add(r.keyword); else n.delete(r.keyword); return n; })} />
                          </td>
                          <td className="px-2 py-1.5 text-navy">{r.keyword}{isSaved && <span className="ml-1.5 text-[11px] text-zinc-500">(saved)</span>}</td>
                          <td className="px-2 py-1.5 text-right"><VolumeCell m={r} /></td>
                          <td className="px-2 py-1.5 text-right text-xs text-zinc-600">{r.competition ?? '—'}</td>
                          <td className="px-2 py-1.5 text-right text-xs tabular text-zinc-600">{fmtMoney(r.cpc)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <PageSelect pages={pages} value={pageId} onChange={setPageId} label="Page for selected ideas" className="min-w-64" />
                <Button disabled={picked.size === 0}
                  onClick={async () => { await onSave(result.rows.filter((r) => picked.has(r.keyword)), pageId, result.fetchedAt); setPicked(new Set()); }}>
                  <Plus className="h-3.5 w-3.5" /> Save {picked.size || ''} selected
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

// ───────────────────────── Saved keywords ─────────────────────────

type SortCol = 'keyword' | 'volume' | 'status' | 'cpc';
const STATUS_ORDER: Record<KeywordStatus, number> = { target: 0, shortlist: 1, idea: 2, rejected: 3 };

function SavedKeywords({ loading, pages, keywords, metricByKeyword, location, onUpdate, onDelete, onRefresh }: {
  loading: boolean; pages: TargetPage[]; keywords: ResearchKeyword[]; metricByKeyword: Map<string, KeywordMetric>; location: Location;
  onUpdate: (id: string, patch: Partial<ResearchKeyword>) => void; onDelete: (k: ResearchKeyword) => void; onRefresh: (ks: ResearchKeyword[]) => void;
}) {
  const [pageFilter, setPageFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<KeywordStatus | 'all'>('all');
  const [sort, setSort] = useState<{ col: SortCol; dir: SortDir }>({ col: 'volume', dir: 'desc' });
  const onSort = useSortToggle<SortCol>(setSort);

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const k of keywords) c.set(k.target_page_id ?? UNASSIGNED, (c.get(k.target_page_id ?? UNASSIGNED) ?? 0) + 1);
    return c;
  }, [keywords]);

  const rows = useMemo(() => {
    const list = keywords.filter((k) =>
      (pageFilter === 'all' || (pageFilter === UNASSIGNED ? k.target_page_id == null : k.target_page_id === pageFilter)) &&
      (statusFilter === 'all' || k.status === statusFilter));
    const vol = (k: ResearchKeyword) => metricByKeyword.get(k.id)?.search_volume ?? -1;
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sort.col) {
        case 'keyword': return a.keyword.localeCompare(b.keyword) * dir;
        case 'status': return (STATUS_ORDER[a.status] - STATUS_ORDER[b.status]) * dir;
        case 'cpc': return ((metricByKeyword.get(a.id)?.cpc ?? -1) - (metricByKeyword.get(b.id)?.cpc ?? -1)) * dir;
        default: return (vol(a) - vol(b)) * dir || a.keyword.localeCompare(b.keyword);
      }
    });
  }, [keywords, pageFilter, statusFilter, sort, metricByKeyword]);

  const unchecked = rows.filter((k) => !metricByKeyword.has(k.id) && k.status !== 'rejected');

  const tab = (id: string, label: string) => (
    <button key={id} onClick={() => setPageFilter(id)} aria-pressed={pageFilter === id}
      className={`h-8 border px-2.5 text-xs ${pageFilter === id ? 'border-navy bg-navy text-white' : 'border-zinc-300 bg-white text-navy hover:border-navy'}`}>
      {label} <span className={pageFilter === id ? 'text-gold' : 'text-zinc-500'}>{counts.get(id) ?? (id === 'all' ? keywords.length : 0)}</span>
    </button>
  );

  return (
    <Card title="Saved keywords" source="google-ads" info="Everything here is saved in Supabase. Set a status to pick your target terms, and star one primary keyword per page."
      subtitle={<>Volumes shown for <strong>{location.location_name}</strong>. Change the location at the top to compare.</>}
      actions={unchecked.length > 0 && dataForSeo.available ? (
        <Button variant="ghost" onClick={() => onRefresh(unchecked)}><RefreshCw className="h-3.5 w-3.5" /> Check {unchecked.length} unchecked</Button>
      ) : undefined}>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by page">
        {tab('all', 'All')}
        {pages.map((p) => tab(p.id, p.name))}
        {tab(UNASSIGNED, 'No page yet')}
      </div>
      <div className="mb-3 flex items-center gap-2 text-xs text-zinc-600">
        <span className="label-caps text-zinc-500">Status</span>
        <select aria-label="Filter by status" className={inputCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as KeywordStatus | 'all')}>
          <option value="all">All statuses</option>
          {KEYWORD_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>

      {loading ? <p className="py-6 text-sm text-zinc-500">Loading saved keywords…</p> : keywords.length === 0 ? (
        <div className="py-8 text-center text-sm text-zinc-600">
          <KeyRound className="mx-auto mb-2 h-5 w-5 text-zinc-400" aria-hidden />
          No keywords saved yet. Add your own above, import the starter list, or search for ideas.
        </div>
      ) : rows.length === 0 ? <p className="py-6 text-center text-sm text-zinc-600">No keywords match these filters.</p> : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="text-xs">
              <tr className="border-b border-zinc-300">
                <th className="w-8 px-2 py-2.5"><span className="sr-only">Primary</span></th>
                <SortHeader label="Keyword" col="keyword" sort={sort} onSort={onSort} align="left" />
                <th className="px-3 py-2.5 text-left font-semibold text-navy">Page</th>
                <SortHeader label="Status" col="status" sort={sort} onSort={onSort} align="left" />
                <SortHeader label="Monthly searches" col="volume" sort={sort} onSort={onSort} title="Google Ads average monthly searches (last 12 months)" />
                <th className="px-3 py-2.5 text-right font-semibold text-navy" title="Google Ads advertiser competition, not organic difficulty">Ads comp.</th>
                <SortHeader label="CPC" col="cpc" sort={sort} onSort={onSort} />
                <th className="px-3 py-2.5 text-left font-semibold text-navy">Source</th>
                <th className="w-10 px-2 py-2.5"><span className="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((k, i) => {
                const m = metricByKeyword.get(k.id);
                return (
                  <tr key={k.id} className={`${i % 2 ? 'bg-zinc-50' : ''} ${k.status === 'rejected' ? 'text-zinc-400' : ''}`}>
                    <td className="px-2 py-1.5">
                      <button onClick={() => onUpdate(k.id, { is_primary: !k.is_primary })} aria-pressed={k.is_primary} aria-label={`Primary keyword: ${k.keyword}`}
                        title={k.is_primary ? 'Primary keyword for its page' : 'Mark as the primary keyword for its page'}>
                        <Star className={`h-4 w-4 ${k.is_primary ? 'fill-gold text-navy' : 'text-zinc-400 hover:text-navy'}`} />
                      </button>
                    </td>
                    <td className="px-3 py-1.5 font-medium text-navy">{k.keyword}</td>
                    <td className="px-3 py-1.5">
                      <PageSelect pages={pages} value={k.target_page_id} onChange={(v) => onUpdate(k.id, { target_page_id: v })} label={`Page for ${k.keyword}`} className="h-8 w-56 text-xs" />
                    </td>
                    <td className="px-3 py-1.5">
                      <select aria-label={`Status for ${k.keyword}`} className={`${inputCls} h-8 text-xs`} value={k.status} onChange={(e) => onUpdate(k.id, { status: e.target.value as KeywordStatus })}>
                        {KEYWORD_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-1.5 text-right"><VolumeCell m={m} /></td>
                    <td className="px-3 py-1.5 text-right text-xs text-zinc-600">{m?.competition ?? '—'}</td>
                    <td className="px-3 py-1.5 text-right text-xs tabular text-zinc-600">{fmtMoney(m?.cpc ?? null)}</td>
                    <td className="px-3 py-1.5 text-xs text-zinc-500">{SOURCE_LABEL[k.source]}</td>
                    <td className="px-2 py-1.5">
                      <button onClick={() => onDelete(k)} aria-label={`Remove ${k.keyword}`} className="text-zinc-400 hover:text-bad"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!dataForSeo.available && keywords.length > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500"><TriangleAlert className="h-3.5 w-3.5" /> Volume lookups need the DataForSEO function. Your keywords still save.</p>
      )}
    </Card>
  );
}

// ───────────────────────── Search Console (real clicks for gcfroofs.com) ─────────────────────────

function SearchConsoleReport({ saved }: { saved: Set<string> }) {
  const [dimension, setDimension] = useState<'query' | 'page'>('query');
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'ok' | 'error'; report?: GscReport; error?: string }>({ status: 'idle' });
  const load = useCallback(async (dim: 'query' | 'page') => {
    setState((st) => ({ ...st, status: 'loading' }));
    try { setState({ status: 'ok', report: await searchConsole.report(dim, 28) }); }
    catch (e) { setState({ status: 'error', error: (e as Error).message }); }
  }, []);
  useEffect(() => { if (searchConsole.available) load(dimension); }, [dimension, load]);

  const r = state.report;
  const fmtPos = (n: number) => n.toFixed(1);
  return (
    <Card title="What people searched to find gcfroofs.com" source="search-console"
      info="Google Search Console: real searches where gcfroofs.com showed up. Search Console data runs about 3 days behind, so the range ends 3 days ago."
      subtitle={r ? <>{r.site} · {r.start_date} to {r.end_date} · {r.rows.length.toLocaleString('en-US')} {r.dimension === 'query' ? 'searches' : 'pages'}</> : 'Last 28 complete days'}
      actions={
        <div className="inline-flex gap-1" role="group" aria-label="Group by">
          {(['query', 'page'] as const).map((d) => (
            <button key={d} aria-pressed={dimension === d} onClick={() => setDimension(d)}
              className={`h-8 border px-3 font-display text-[11px] uppercase tracking-[0.1em] ${dimension === d ? 'border-navy bg-navy text-white' : 'border-zinc-300 bg-white text-navy hover:border-navy'}`}>
              {d === 'query' ? 'Searches' : 'Pages'}
            </button>
          ))}
        </div>
      }>
      {!searchConsole.available ? (
        <Notice tone="info">Connect Supabase and the Search Console function to see real searches. The README has the steps.</Notice>
      ) : state.status === 'error' ? (
        <Notice tone="error">Couldn’t read Search Console: {state.error} <button className="underline" onClick={() => load(dimension)}>Retry</button></Notice>
      ) : !r ? (
        <p className="text-sm text-zinc-500" role="status">Loading from Search Console…</p>
      ) : r.rows.length === 0 ? (
        <p className="text-sm text-zinc-600">Search Console has no data for this range yet.</p>
      ) : (
        <div className={`max-h-[520px] overflow-auto ${state.status === 'loading' ? 'opacity-60' : ''}`}>
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white text-left text-xs text-navy">
              <tr className="border-b border-zinc-200">
                <th className="px-2 py-2">{r.dimension === 'query' ? 'Search' : 'Page'}</th>
                <th className="px-2 py-2 text-right">Clicks</th>
                <th className="px-2 py-2 text-right">Impressions</th>
                <th className="px-2 py-2 text-right">CTR</th>
                <th className="px-2 py-2 text-right" title="Average position in Google results (1 = top)">Avg. position</th>
              </tr>
            </thead>
            <tbody>
              {[...r.rows].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 200).map((row) => (
                <tr key={row.key} className="border-b border-zinc-100 odd:bg-zinc-50/60">
                  <td className="max-w-[420px] truncate px-2 py-1.5 text-navy" title={row.key}>
                    {r.dimension === 'page' ? row.key.replace(/^https?:\/\/[^/]+/, '') || '/' : row.key}
                    {r.dimension === 'query' && saved.has(row.key.toLowerCase()) && <span className="ml-2 text-[10px] uppercase tracking-[0.1em] text-zinc-500">(saved)</span>}
                  </td>
                  <td className="px-2 py-1.5 text-right tabular">{row.clicks.toLocaleString('en-US')}</td>
                  <td className="px-2 py-1.5 text-right tabular">{row.impressions.toLocaleString('en-US')}</td>
                  <td className="px-2 py-1.5 text-right tabular">{(row.ctr * 100).toFixed(1)}%</td>
                  <td className="px-2 py-1.5 text-right tabular">{fmtPos(row.position)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {r.rows.length > 200 && <p className="mt-2 text-xs text-zinc-500">Showing the top 200 of {r.rows.length.toLocaleString('en-US')}, sorted by clicks.</p>}
          <p className="mt-2 text-xs text-zinc-500">Fetched {fmtDate(r.fetched_at)}. Google hides very rare searches for privacy, so totals here can be lower than the Search Console overview.</p>
        </div>
      )}
    </Card>
  );
}
