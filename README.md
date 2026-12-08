# Frontline Roofing: SEO + AEO Dashboard (build step 1 of 4)

A private dashboard for **gcfroofs.com** that ranks everything by **leads from money pages** (service and location pages), not by vanity metrics.
Stack: React 19 + TypeScript + Tailwind v4 + Recharts, built with Vite, hosted on Vercel. Supabase stores keyword research.

## Where every number comes from

Every box in the app carries a source label, so you can always tell real numbers from made-up ones:

| Label | Meaning |
|---|---|
| **SAMPLE DATA · NOT REAL** (dashed, flask icon) | Made-up numbers from `src/data/mock/`, used only to design the layout. Not from gcfroofs.com, Google or any tool. |
| **GOOGLE ADS VIA DATAFORSEO** (green, database icon) | Real Google Ads keyword data from your DataForSEO account, saved with the location and date it was measured. |
| **GOOGLE SEARCH CONSOLE** (green, database icon) | Real clicks, impressions and positions for gcfroofs.com. |

Today the **Dashboard is all sample data**, and a banner at the top says so. The **Keywords** page shows real Google Ads data once Supabase and DataForSEO are connected.
The labels live in `src/data/sources.ts`. A dashboard widget cannot be built without one (`source` is a required prop), and `scripts/audit.cjs` checks that every widget and KPI tile shows its label.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
```

Dev switches for testing widget states (add them to the URL):

| Param | Effect |
|---|---|
| `?fail=leads,aiTrend` (or `?fail=all`) | The named service calls throw, so you can see each widget's **error** state |
| `?delay=4000` | Forces latency in ms, so you can see the **loading** skeletons |
| Filters that match nothing (e.g. pick a location page and turn on only "Research") | Shows the **empty** states |

Service-call names: `kpis`, `leads`, `rankMovement`, `serpFeatures`, `aiTrend`, `insights`, `pageOptions`.

## Requirements audit

`node scripts/audit.cjs` (with `npm run dev` running) opens the app in a headless browser and checks every goal from the step 1 brief: sidebar order, placeholders, each widget, that every filter changes the data, loading, empty and error states, mock-data coverage, and phone layout. It prints PASS or FAIL for each check.

## Brand styling

The look follows the Frontline Roofing Brand Guideline. The layout pattern comes from the reference screenshot: a navy sidebar and header, coloured KPI tiles with a folded corner, white cards with a gold top rule, and striped tables.

- **Tokens** live in `src/index.css`: `navy #0D1C2B`, `gold #F8BC0A`, `navy-panel #253340` and `navy-muted #4A5560`. Tailwind's `zinc-*` scale is remapped to the brand's navy tint scale, so any gray utility class is already on-brand.
- **Fonts:** Quantico is used for headings, KPI numbers and all-caps labels (`font-display`, `.label-caps`). IBM Plex Sans is used for body text. Both are bundled with `@fontsource`, so the browser makes no calls to Google Fonts.
- **Gold rules:** gold is used only for rules, icons, buttons, labels on navy, and backgrounds that carry navy text. It is never used for text on white (the guideline gives about 1.7:1 contrast).
- **Chart colours:** a brand-derived blue, a deeper brand gold, teal and violet. These were checked for colour-blind separation. Pure navy and the gray tints fail that check because they blur together. The chart's Table view gives an accessible alternative for the lower-contrast gold line.
- Green and red appear only on up and down movement, and always next to an arrow.
- **Logo:** `public/brand/frontline-logo.png` is the original navy and gold logo. `frontline-logo-reversed.png` swaps the navy for white so it shows on the navy sidebar, with the gold unchanged. `favicon.png` is the browser-tab icon.

## Folder structure

```
src/
├── data/                         ← THE DATA LAYER: the only place numbers come from
│   ├── index.ts                  single import surface for the UI
│   ├── types.ts                  shared, source-agnostic types (filters, entities, payloads)
│   ├── dashboardService.ts       Dashboard KPI row (composes the section services)
│   ├── keywordsService.ts        Keywords
│   ├── pagesService.ts           Pages & Content: leads, calls, forms, sessions, money-page list
│   ├── rankingsService.ts        SERP & Rankings: rank movement, avg rank, SERP feature wins/losses
│   ├── competitionService.ts     Competition: 4 competitors + optional strongroofs.com
│   ├── gapService.ts             Gap Analysis: cities with no dedicated page
│   ├── technicalLocalService.ts  Technical & Local: Core Web Vitals, schema, GBP, NAP, indexing
│   ├── aiInsightsService.ts      Reports & AI Insights: AI citation trend + opportunities/alerts
│   ├── filters.ts                applies the global filters to entities
│   ├── dates.ts                  date-range helpers (presets, current/previous window)
│   ├── simulate.ts               mock latency + ?fail= / ?delay= switches (delete when going live)
│   └── mock/
│       ├── seed.ts               pages (19: 13 money + 6 supporting), 34 keywords, 5 competitors
│       └── generators.ts         seeded, deterministic daily series (leads, ranks, features, AI citations)
├── context/FiltersContext.tsx    global filters (money page, date range, priority tags), saved to localStorage
├── hooks/useServiceData.ts       loading / error / success state for any service call
├── components/
│   ├── layout/                   Sidebar (8 sections), TopBar, AppLayout, PageHeader
│   ├── filters/                  MoneyPageFilter, DateRangePicker, PriorityTagFilter
│   └── ui/                       Widget (brand card + loading/empty/error), Segmented buttons, InfoBadge, shared bits
├── pages/
│   ├── Dashboard.tsx
│   ├── dashboard/                KpiCards, LeadsByPageTable, OpportunitiesAlerts,
│   │                             RankMovement, SerpFeatures, AiVisibilityChart
│   └── ComingSoon.tsx            placeholder for the 7 sections not built yet (shows deep-link context)
└── nav.ts                        sidebar items → routes → the service each section will use
```

## Where data will come from later

Every service exports async functions that take `GlobalFilters` and return types from `types.ts`.
To go live, replace the body of a service with an API adapter that returns the **same types**. No component changes are needed.

| Service | Planned real source |
|---|---|
| `pagesService` | GA4 Data API (Organic Search landings, key events) + call tracking |
| `keywordsService` | Your keyword list + DataForSEO Keywords Data (volume) + Google Search Console queries |
| `rankingsService` | DataForSEO SERP API, localized per city (organic, Local Pack, PAA, snippet, AI Overview); GSC position as a cross-check |
| `competitionService` | DataForSEO SERP results for all domains + DataForSEO Labs |
| `gapService` | DataForSEO Labs ranked keywords / domain intersection, joined with your page inventory |
| `technicalLocalService` | PageSpeed Insights / CrUX, GSC URL Inspection, schema validation, Google Business Profile APIs |
| `aiInsightsService` | AI Overview references from the SERP API; ChatGPT / Perplexity / Gemini tracking via an LLM-mentions provider or your own scheduled prompts. The insight rules can stay as they are. |

## How the filters work

- **Money page**: limits pages to the one you pick, and keywords to the ones that target that page.
- **Date range**: presets (7 / 28 / 90 days, 6 months) or a custom range up to 12 months back. KPI changes compare against the previous period of the same length. Ranks are taken on the last day of the range, and the 7-day and 30-day moves are counted back from that day.
- **Priority tags** (Money / Supporting / Research): filter both pages and keywords by their tag.

## Opportunity and alert scoring (assumptions to tune with real data)

Items are ranked by **estimated leads per month**, using:
- an assumed CTR curve for local search (#1 ≈ 28%, #3 ≈ 11%, #10 ≈ 2.5%)
- assumed click-to-lead rates (Money 6%, Supporting 2%, Research 1%)

Both are in `aiInsightsService.ts`. Replace them with your own GSC and GA4 numbers once those are connected.

## Keyword Research workspace (`/keywords`)

Research and save keywords for the planned service pages, then pick target terms. Everything saves to **Supabase**. Search volumes come from **Google Ads via DataForSEO** and are stored with the location and date they were measured for. The app never estimates a number: a keyword with no lookup shows “Not checked”, and one Google Ads has no data for shows “No data”.

What it does:
- Six planned pages are pre-loaded: Roof Inspection, Chimney Repair, Siding, and Gulfport / Hattiesburg / Picayune Metal Roofing Services. You can add more.
- Add keywords by typing or pasting, or import the 36 starter keywords (words only; their mock numbers are not copied).
- **Find related keywords**: Google Ads keyword ideas for up to 20 seed phrases (one paid DataForSEO request per search).
- **Refresh volumes**: one paid request checks all saved keywords for the chosen location (United States, Mississippi, or a Mississippi city/DMA from DataForSEO’s free locations list).
- Per keyword: target page, status (Idea → Shortlist → Target, or Rejected), a primary-keyword star, and Google Ads volume, advertiser competition and CPC.

### Setup (one time)

1. **Supabase project.** In the SQL editor, run `supabase/migrations/20261207000000_keyword_research.sql`.
2. **Sign-in.** Authentication > Users > *Add user* (your email + password). Then Authentication > Providers > Email: turn **off** “Allow new users to sign up”, so no one else can create an account. Tables are locked to signed-in users (row-level security).
3. **App settings.** `cp .env.example .env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Project settings > API).
4. **DataForSEO.** Your DataForSEO login stays on the server, never in the browser:
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   npx supabase secrets set DATAFORSEO_LOGIN=you@example.com DATAFORSEO_PASSWORD=your-api-password
   npx supabase functions deploy dataforseo
   ```
   The API password is on DataForSEO’s API access page (it differs from your website password).

### Google Search Console (real searches for gcfroofs.com)

The Keywords page has a **“What people searched to find gcfroofs.com”** table: real searches (or pages) with clicks, impressions, click rate and average position for the last 28 complete days. Search Console runs about 3 days behind, so the range ends 3 days ago. It is free.

The app reads it through a Google **service account** (a robot Google user). You add the robot as a user on your Search Console property, so your own Google password never touches the app. One-time setup:

1. **Google Cloud project.** At console.cloud.google.com, sign in with any Google account, create a project (e.g. “Frontline SEO”), then *APIs & Services > Library* > **Google Search Console API** > *Enable*.
2. **Service account.** *IAM & Admin > Service accounts > Create service account* (name it “gsc-reader”, skip the optional role steps). Open it > *Keys > Add key > Create new key > JSON*. A .json file downloads. Keep it private.
3. **Give it access in Search Console.** At search.google.com/search-console, signed in with the account that manages gcfroofs.com: *Settings > Users and permissions > Add user*, paste the service account email (ends in `iam.gserviceaccount.com`), permission **Restricted** (read-only).
4. **Supabase secrets** (*Edge Functions > Secrets*):
   - `GSC_SERVICE_ACCOUNT_JSON` = the whole contents of the .json file
   - `GSC_SITE_URL` = `sc-domain:gcfroofs.com` for a Domain property, or the exact URL (e.g. `https://gcfroofs.com/`) for a URL-prefix property
5. **Deploy the function** `supabase/functions/gsc` (dashboard: *Edge Functions > Deploy a new function > Via editor*, name it `gsc`, paste `index.ts`; or `npx supabase functions deploy gsc`).

### Tests

- `node scripts/keyword-research.test.cjs` runs 29 browser checks with the app started in test mode (`VITE_KEYWORD_STORE=local VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=test npx vite --port 5174`). Test mode keeps data in the browser and shows a banner; DataForSEO is replaced by clearly marked test fixtures.
- The SQL migration was run on PostgreSQL 16, including a re-run, the case-insensitive duplicate rule, the latest-reading view, and the signed-in-only access rules.
- Not yet run against a live Supabase project or the live DataForSEO API: that needs your accounts.
