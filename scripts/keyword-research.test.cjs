/**
 * Browser test for the Keyword Research workspace (no real Supabase or DataForSEO).
 * Start the app in test mode first:
 *   VITE_KEYWORD_STORE=local VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=test npx vite --port 5174
 * then: node scripts/keyword-research.test.cjs
 * The edge function is intercepted with FIXTURE responses (marked below). They are
 * test inputs only and never shipped to the app.
 */
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:5174';
let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); if (!ok) failures++; };

// FIXTURE: shaped like DataForSEO Google Ads results, values are test-only.
const fixture = (keywords) => keywords.map((k, i) => ({
  keyword: k, search_volume: i === 0 ? null : 10 * (i + 1), competition: 'LOW', competition_index: 5,
  cpc: 1.5, low_top_of_page_bid: 1, high_top_of_page_bid: 3, monthly_searches: [],
}));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const calls = [];
  await page.route('**/functions/v1/dataforseo', async (route) => {
    const body = route.request().postDataJSON();
    calls.push(body);
    if (body.action === 'locations') return route.fulfill({ json: { locations: [{ location_code: 99901, location_name: 'Mississippi,United States', location_type: 'State' }] } });
    if (body.action === 'volume') return route.fulfill({ json: { metrics: fixture(body.keywords), cost: 0.05, fetched_at: new Date().toISOString() } });
    if (body.action === 'suggestions') {
      if (body.seeds.includes('fail me')) return route.fulfill({ status: 502, json: { error: 'DataForSEO: test failure' } });
      return route.fulfill({ json: { metrics: fixture(['chimney repair near me', 'chimney repair cost', 'chimney leak repair']), cost: 0.075, fetched_at: new Date().toISOString() } });
    }
    return route.fulfill({ status: 400, json: { error: 'Unknown action' } });
  });

  // FIXTURE: shaped like Google Search Console searchAnalytics rows, values are test-only.
  let gscFail = false;
  await page.route('**/functions/v1/gsc', async (route) => {
    const body = route.request().postDataJSON();
    calls.push({ gsc: body });
    if (gscFail) return route.fulfill({ status: 403, json: { error: 'Search Console refused access. Add test@example.iam.gserviceaccount.com as a user on the property.' } });
    const rows = body.dimension === 'page'
      ? [{ key: 'https://gcfroofs.com/roof-repair/', clicks: 3, impressions: 90, ctr: 0.0333, position: 8.4 }]
      : [{ key: 'gsc fixture low', clicks: 1, impressions: 40, ctr: 0.025, position: 12.25 }, { key: 'gsc fixture high', clicks: 7, impressions: 120, ctr: 0.0583, position: 4.04 }];
    return route.fulfill({ json: { site: 'sc-domain:gcfroofs.com', dimension: body.dimension, start_date: '2026-11-08', end_date: '2026-12-05', rows, fetched_at: new Date().toISOString() } });
  });

  await page.goto(`${BASE}/keywords`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByText('Test mode').waitFor();
  check('test-mode banner visible', true);
  check('empty state shown', await page.getByText('No keywords saved yet').isVisible());

  const tabs = page.getByRole('group', { name: 'Filter by page' });
  for (const p of ['Roof Inspection', 'Chimney Repair', 'Siding', 'Gulfport Metal Roofing Services', 'Hattiesburg Metal Roofing Services', 'Picayune Metal Roofing Services'])
    check(`page tab: ${p}`, await tabs.getByRole('button', { name: new RegExp(`^${p}`) }).isVisible());

  // location list loaded from (free) locations call
  const opts = await page.getByLabel('Search volume location').locator('option').allTextContents();
  check('location list includes Mississippi', opts.some((o) => o.startsWith('Mississippi')), opts.join(' | '));

  // import starter list
  await page.getByRole('button', { name: /Import starter list/ }).click();
  await page.getByText(/Starter keywords: saved 36/).waitFor();
  check('36 starter keywords saved', true);
  const nc = await page.getByText('Not checked', { exact: true }).count();
  check('starter volumes show Not checked (no mock numbers copied)', nc === 36, `count ${nc}`);
  check('import button hidden after import', !(await page.getByRole('button', { name: /Import starter list/ }).isVisible()));

  // manual add with duplicate + page
  await page.getByLabel('Keywords to add').fill('Chimney Repair Hattiesburg MS\nchimney repair hattiesburg ms\nroof repair hattiesburg ms');
  await page.getByLabel('Page for new keywords').selectOption({ label: 'Chimney Repair' });
  await page.getByRole('button', { name: /Save 3 keywords/ }).click();
  await page.getByText(/Added keywords: saved 1, skipped 2/).waitFor();
  check('manual add dedupes (case-insensitive + already saved)', true);
  await tabs.getByRole('button', { name: /^Chimney Repair/ }).click();
  check('page filter shows assigned keyword', await page.getByRole('cell', { name: 'chimney repair hattiesburg ms', exact: true }).isVisible());
  check('page filter hides others', !(await page.getByRole('cell', { name: 'roofer gulfport ms', exact: true }).isVisible()));
  await tabs.getByRole('button', { name: /^All/ }).click();

  // edit status, primary, page
  await page.getByLabel('Status for roofer gulfport ms').selectOption('target');
  await page.getByLabel('Page for roofer gulfport ms').selectOption({ label: 'Gulfport Metal Roofing Services' });
  await page.getByLabel('Primary keyword: roofer gulfport ms').click();
  await page.waitForTimeout(300);
  await page.reload();
  await page.getByLabel('Status for roofer gulfport ms').waitFor();
  check('status persisted after reload', (await page.getByLabel('Status for roofer gulfport ms').inputValue()) === 'target');
  check('primary persisted', (await page.getByLabel('Primary keyword: roofer gulfport ms').getAttribute('aria-pressed')) === 'true');
  check('page persisted', (await page.getByLabel('Page for roofer gulfport ms').locator('option:checked').textContent()) === 'Gulfport Metal Roofing Services');

  // volume refresh for all (fixture), then check stored with location label
  await page.getByLabel('Search volume location').selectOption({ label: 'Mississippi (State)' });
  await page.getByRole('button', { name: /Refresh volumes/ }).click();
  await page.getByText(/Saved volumes for 37 keywords \(Mississippi,United States\)/).waitFor();
  const volCall = calls.find((c) => c.action === 'volume');
  check('volume call sent location_code of chosen location', volCall && volCall.location_code === 99901);
  check('volume call batched all 37 keywords in one request', volCall && volCall.keywords.length === 37);
  check('null volume rendered as "No data", not 0', (await page.getByText('No data', { exact: true }).count()) === 1);
  check('Not checked gone after refresh', (await page.getByText('Not checked', { exact: true }).count()) === 0);
  // switching location shows readings per location
  await page.getByLabel('Search volume location').selectOption({ label: 'United States' });
  await page.waitForTimeout(400);
  check('other location shows Not checked (readings are per location)', (await page.getByText('Not checked', { exact: true }).count()) === 37);
  await page.getByLabel('Search volume location').selectOption({ label: 'Mississippi (State)' });

  // ideas
  await page.getByLabel('Seed keywords').fill('chimney repair');
  await page.getByRole('button', { name: /Get ideas/ }).click();
  await page.getByText(/3 ideas/).waitFor();
  await page.getByLabel('Select chimney repair cost').check();
  await page.getByLabel('Select chimney leak repair').check();
  await page.getByLabel('Page for selected ideas').selectOption({ label: 'Chimney Repair' });
  await page.getByRole('button', { name: /Save 2 selected/ }).click();
  await page.getByText(/Saved 2 ideas/).waitFor();
  check('ideas saved with their Google Ads reading (no extra lookup)', (await page.getByRole('row', { name: /chimney leak repair/ }).last().textContent()).includes('30'));
  check('saved idea marked "(saved)" in results', await page.getByText('(saved)').first().isVisible());

  // error surfaces
  await page.getByLabel('Seed keywords').fill('fail me');
  await page.getByRole('button', { name: /Get ideas/ }).click();
  await page.getByText(/Keyword ideas failed: DataForSEO: test failure/).waitFor();
  check('API error shown to user', true);

  // delete
  await page.getByLabel('Remove chimney leak repair').click();
  await page.getByText(/Removed “chimney leak repair”/).waitFor();
  check('delete works', (await page.getByRole('row').filter({ has: page.getByLabel('Remove chimney leak repair') }).count()) === 0);

  // add page
  await page.getByLabel('New page name').fill('Gutter Installation');
  await page.getByRole('button', { name: /Add page/ }).click();
  await page.getByText(/Added page “Gutter Installation”/).waitFor();
  check('new page tab appears', await tabs.getByRole('button', { name: /^Gutter Installation/ }).isVisible());

  // Search Console report
  const gsc = page.locator('section', { hasText: 'What people searched to find gcfroofs.com' });
  await gsc.getByText('gsc fixture high').waitFor();
  check('GSC: labelled with Search Console as the source', (await gsc.locator('[data-source="search-console"]').count()) === 1);
  check('GSC: shows site and exact date range', (await gsc.innerText()).includes('sc-domain:gcfroofs.com · 2026-11-08 to 2026-12-05'));
  const firstRow = await gsc.locator('tbody tr').first().innerText();
  check('GSC: sorted by clicks, values passed through unchanged', /gsc fixture high\s+7\s+120\s+5\.8%\s+4\.0/.test(firstRow), firstRow.replace(/\s+/g, ' '));
  check('GSC: asked for the last 28 days of searches', calls.some((c) => c.gsc && c.gsc.action === 'queries' && c.gsc.dimension === 'query' && c.gsc.days === 28));
  await gsc.getByRole('button', { name: 'Pages' }).click();
  await gsc.getByText('/roof-repair/').waitFor();
  check('GSC: Pages view shows page paths', true);
  gscFail = true;
  await gsc.getByRole('button', { name: 'Searches' }).click();
  await gsc.getByText(/Couldn’t read Search Console: Search Console refused access/).waitFor();
  check('GSC: access error shown in plain words with Retry', await gsc.getByRole('button', { name: 'Retry' }).isVisible());
  gscFail = false;
  await gsc.getByRole('button', { name: 'Retry' }).click();
  await gsc.getByText('gsc fixture high').waitFor();
  check('GSC: Retry recovers', true);

  // phone layout: no horizontal page overflow
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const wide = overflow > 1 ? await page.evaluate(() => [...document.querySelectorAll('body *')]
    .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && !(e.parentElement && e.parentElement.getBoundingClientRect().right > window.innerWidth + 1))
    .slice(0, 5).map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} r=${Math.round(e.getBoundingClientRect().right)}`).join(', ')) : '';
  check('phone: page does not scroll sideways', overflow <= 1, `overflow ${overflow}px ${wide}`);

  await browser.close();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
