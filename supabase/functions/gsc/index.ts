// Supabase Edge Function: reads Google Search Console for gcfroofs.com, server-side.
// It signs in as a Google Cloud *service account* that you add as a user on your
// Search Console property, so no Google password or OAuth screen is involved.
//
// Secrets (Supabase dashboard > Edge Functions > Secrets):
//   GSC_SERVICE_ACCOUNT_JSON  the whole JSON key file of the service account
//   GSC_SITE_URL              e.g. sc-domain:gcfroofs.com  or  https://gcfroofs.com/
// JWT verification stays ON, so only signed-in app users can call it.
//
// Actions (POST JSON body):
//   { action: 'sites' }                                  which properties the service account can read (free; setup check)
//   { action: 'queries', days?: 28, dimension?: 'query' | 'page' }
//
// Numbers are passed through exactly as Search Console reports them.
// Docs: https://developers.google.com/webmaster-tools/v1/searchanalytics/query

import { importPKCS8, SignJWT } from 'npm:jose@5';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const API = 'https://www.googleapis.com/webmasters/v3';

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

function serviceAccount(): { client_email: string; private_key: string } {
  const raw = Deno.env.get('GSC_SERVICE_ACCOUNT_JSON');
  if (!raw) throw new HttpError(500, 'Search Console is not set up: add the GSC_SERVICE_ACCOUNT_JSON secret in Supabase.');
  try {
    const sa = JSON.parse(raw);
    if (!sa.client_email || !sa.private_key) throw new Error();
    return sa;
  } catch {
    throw new HttpError(500, 'GSC_SERVICE_ACCOUNT_JSON is not a valid service account key file. Paste the whole downloaded .json file.');
  }
}

async function accessToken(): Promise<string> {
  const sa = serviceAccount();
  const key = await importPKCS8(sa.private_key, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: SCOPE })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(sa.client_email).setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now).setExpirationTime(now + 3600).sign(key);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new HttpError(502, `Google sign-in failed: ${data.error_description ?? data.error ?? res.status}`);
  return data.access_token;
}

// deno-lint-ignore no-explicit-any
async function google(path: string, token: string, body?: unknown): Promise<any> {
  const res = await fetch(`${API}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 403) throw new HttpError(403, `Search Console refused access. Add ${serviceAccount().client_email} as a user on the property (Settings > Users and permissions). ${data.error?.message ?? ''}`.trim());
  if (!res.ok) throw new HttpError(502, `Search Console: ${data.error?.message ?? res.status}`);
  return data;
}

/** YYYY-MM-DD in Pacific time (Search Console dates are Pacific). */
function pacificDate(d: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(d);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const token = await accessToken();
    switch (body.action) {
      case 'sites': {
        const data = await google('sites', token);
        return json({ service_account: serviceAccount().client_email, configured_site: Deno.env.get('GSC_SITE_URL') ?? null, sites: data.siteEntry ?? [] });
      }
      case 'queries': {
        const site = Deno.env.get('GSC_SITE_URL');
        if (!site) throw new HttpError(500, 'Add the GSC_SITE_URL secret in Supabase (for example sc-domain:gcfroofs.com).');
        const days = Math.min(Math.max(Number(body.days) || 28, 1), 480);
        const dimension = body.dimension === 'page' ? 'page' : 'query';
        // Search Console data lags ~2-3 days; end 3 days ago so every day in the range is complete.
        const end = new Date(Date.now() - 3 * 86_400_000);
        const start = new Date(end.getTime() - (days - 1) * 86_400_000);
        const range = { start_date: pacificDate(start), end_date: pacificDate(end) };
        const data = await google(`sites/${encodeURIComponent(site)}/searchAnalytics/query`, token, {
          startDate: range.start_date, endDate: range.end_date, dimensions: [dimension], rowLimit: 1000, type: 'web',
        });
        // deno-lint-ignore no-explicit-any
        const rows = (data.rows ?? []).map((r: any) => ({ key: r.keys[0], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }));
        return json({ site, dimension, ...range, rows, fetched_at: new Date().toISOString() });
      }
      default:
        return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    return json({ error: e instanceof Error ? e.message : String(e) }, status);
  }
});
