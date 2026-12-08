// Supabase Edge Function: a thin, server-side proxy to DataForSEO.
// It keeps your DataForSEO login out of the browser. Set the secrets once:
//   supabase secrets set DATAFORSEO_LOGIN=... DATAFORSEO_PASSWORD=...
// Deploy (JWT verification stays ON, so only signed-in users can call it):
//   supabase functions deploy dataforseo
//
// Actions (POST JSON body):
//   { action: 'volume',      keywords: string[], location_code: number }
//   { action: 'suggestions', seeds: string[],    location_code: number }
//   { action: 'locations',   state?: string }     (free endpoint; US locations)
//
// Data source: DataForSEO Keywords Data API, Google Ads endpoints. Numbers are
// returned exactly as Google Ads reports them; nothing is estimated here.
// Docs: https://docs.dataforseo.com/v3/keywords_data/google_ads/search_volume/live/

const API = 'https://api.dataforseo.com/v3/keywords_data/google_ads';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

function authHeader() {
  const login = Deno.env.get('DATAFORSEO_LOGIN');
  const password = Deno.env.get('DATAFORSEO_PASSWORD');
  if (!login || !password) throw new HttpError(500, 'DataForSEO is not set up: add DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD as Supabase secrets.');
  return 'Basic ' + btoa(`${login}:${password}`);
}

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// deno-lint-ignore no-explicit-any
async function call(path: string, method: 'GET' | 'POST', body?: unknown): Promise<any> {
  const res = await fetch(`${API}/${path}`, {
    method,
    headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new HttpError(502, `DataForSEO HTTP ${res.status}`);
  if (data.status_code !== 20000) throw new HttpError(502, `DataForSEO: ${data.status_message}`);
  const task = data.tasks?.[0];
  if (!task || task.status_code !== 20000) throw new HttpError(502, `DataForSEO task: ${task?.status_message ?? 'no task returned'}`);
  return { result: task.result ?? [], cost: Number(task.cost ?? 0) };
}

// deno-lint-ignore no-explicit-any
function mapMetric(r: any) {
  return {
    keyword: String(r.keyword),
    search_volume: r.search_volume ?? null,
    competition: r.competition ?? null,
    competition_index: r.competition_index ?? null,
    cpc: r.cpc ?? null,
    low_top_of_page_bid: r.low_top_of_page_bid ?? null,
    high_top_of_page_bid: r.high_top_of_page_bid ?? null,
    monthly_searches: r.monthly_searches ?? null,
  };
}

function cleanKeywords(list: unknown, max: number): string[] {
  if (!Array.isArray(list)) throw new HttpError(400, 'keywords must be an array of strings');
  const out = [...new Set(list.map((k) => String(k).trim().toLowerCase()).filter(Boolean))];
  if (out.length === 0) throw new HttpError(400, 'No keywords given');
  if (out.length > max) throw new HttpError(400, `Too many keywords (max ${max} per request)`);
  const bad = out.find((k) => k.length > 80 || k.split(/\s+/).length > 10);
  if (bad) throw new HttpError(400, `"${bad}" is too long (Google Ads allows 80 characters and 10 words)`);
  return out;
}

function locationCode(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, 'location_code is required');
  return n;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    switch (body.action) {
      case 'volume': {
        const keywords = cleanKeywords(body.keywords, 1000);
        const { result, cost } = await call('search_volume/live', 'POST', [
          { keywords, location_code: locationCode(body.location_code), language_code: 'en' },
        ]);
        return json({ metrics: result.map(mapMetric), cost, fetched_at: new Date().toISOString() });
      }
      case 'suggestions': {
        const seeds = cleanKeywords(body.seeds, 20);
        const { result, cost } = await call('keywords_for_keywords/live', 'POST', [
          { keywords: seeds, location_code: locationCode(body.location_code), language_code: 'en', sort_by: 'search_volume' },
        ]);
        return json({ metrics: result.map(mapMetric), cost, fetched_at: new Date().toISOString() });
      }
      case 'locations': {
        const { result } = await call('locations/us', 'GET');
        const state = String(body.state ?? 'Mississippi');
        // deno-lint-ignore no-explicit-any
        const rows = (result as any[])
          .filter((l) => l.location_name === 'United States' || l.location_name === `${state},United States` || String(l.location_name).endsWith(`,${state},United States`))
          .map((l) => ({ location_code: l.location_code, location_name: l.location_name, location_type: l.location_type }));
        return json({ locations: rows });
      }
      default:
        return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    return json({ error: e instanceof Error ? e.message : String(e) }, status);
  }
});
