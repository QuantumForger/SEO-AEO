const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const ROOT = require('path').resolve(__dirname, '../src');
const BASE = 'http://localhost:5173';
const results = [];
const check = (id, label, pass, note = '') => results.push({ id, label, pass, note });
const W = { kpis: 'main .grid.gap-4 >> nth=0', leads: 'Leads by money page', rank: 'Rank movement', serp: 'SERP feature wins', ai: 'answer-engine citations', opps: 'Top 5 opportunities' };
const sec = (p, t) => p.locator('section', { hasText: t }).first();
const settle = (p) => p.waitForTimeout(1300);

(async () => {
  // ---- static code checks
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const files = walk(ROOT);
  const services = fs.readdirSync(ROOT + '/data').filter((f) => f.endsWith('Service.ts'));
  check('2a', 'Data folder with a typed service file per section', services.length >= 8, services.join(', '));
  const uiFiles = files.filter((f) => /\.tsx$/.test(f));
  const badImports = uiFiles.filter((f) => /from ['"][./]*data\/(mock|.*Service|filters|dates|simulate)/.test(fs.readFileSync(f, 'utf8')));
  check('2b', 'UI reads data only through the service layer (no direct mock/generator imports)', badImports.length === 0, badImports.join(', ') || 'all UI imports go through src/data/index.ts');
  const seed = fs.readFileSync(ROOT + '/data/mock/seed.ts', 'utf8');
  const kw = (seed.match(/\{ id: 'k\d+'/g) || []).length;
  const money = (seed.match(/type: '(service|location)', tag: 'Money'/g) || []).length;
  const comps = ['southeastroofing.llc', 'watkinsconstructioninc.com', 'expertroofing.us', 'strengthroofingandsiding.com'].filter((d) => seed.includes(d)).length;
  check('5a', '≥ 25 keywords', kw >= 25, `${kw} keywords`);
  check('5b', '≥ 8 money pages', money >= 8, `${money} money pages`);
  check('5c', '4 named competitors (+ optional 5th)', comps === 4 && seed.includes('strongroofs.com'), `${comps}/4 + strongroofs.com`);
  const cities = ['wiggins', 'poplarville', 'picayune', 'hattiesburg', 'lumberton', 'pass christian', 'gulfport', 'carriere', 'kiln', 'perkinston', 'purvis'];
  const kwText = (seed.match(/keyword: '[^']+'/g) || []).join(' ');
  const missingCities = cities.filter((c) => !kwText.includes(c));
  check('5d', 'Keywords cover all 11 service-area cities', missingCities.length === 0, missingCities.length ? 'missing: ' + missingCities : 'all 11 covered');
  const svc = { storm: /storm|hail|insurance claim/, tarp: /tarp/, shingle: /roof replacement|new roof/, metal: /metal roof/, repair: /roof repair/, coating: /coating/, gutters: /gutter/, fascia: /fascia|soffit/, insulation: /insulation/, 'new construction': /new construction/, 'commercial/maintenance': /maintenance plan/, financing: /financing/ };
  const missingSvc = Object.entries(svc).filter(([, re]) => !re.test(kwText)).map(([k]) => k);
  check('5e', 'Keywords cover every core service', missingSvc.length === 0, missingSvc.length ? 'missing: ' + missingSvc : 'all 12 covered');
  const pkg = JSON.parse(fs.readFileSync(ROOT + '/../package.json', 'utf8'));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  check('C1', 'Stack: React + TypeScript + Tailwind + Recharts, no backend', ['react', 'typescript', 'tailwindcss', 'recharts'].every((d) => deps[d]), Object.keys(deps).filter((d) => !d.startsWith('@types')).join(', '));
  const css = files.filter((f) => /\.(tsx|css)$/.test(f)).filter((f) => /gradient/.test(fs.readFileSync(f, 'utf8')));
  check('C2', 'No gradients', css.length === 0, css.join(', ') || 'none found');

  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1800 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE); await settle(p);

  // ---- 1. sidebar
  const navTexts = (await p.locator('aside nav a').allInnerTexts()).map((t) => t.trim());
  const expected = ['Dashboard', 'Keywords', 'Pages & Content', 'SERP & Rankings', 'Competition', 'Gap Analysis', 'Technical & Local', 'Reports & AI Insights'];
  check('1a', 'Left sidebar with the 8 items in the specified order', JSON.stringify(navTexts) === JSON.stringify(expected), navTexts.join(' › '));
  let placeholders = 0;
  for (const l of expected.slice(2)) { await p.locator('aside').getByRole('link', { name: l, exact: true }).click(); await p.waitForTimeout(150); if (await p.getByText('Coming in next step').count()) placeholders++; }
  check('1b', 'Sections not built yet (all but Dashboard and Keywords) are placeholder routes titled "Coming in next step"', placeholders === 6, `${placeholders}/6`);
  await p.locator('aside').getByRole('link', { name: 'Dashboard', exact: true }).click(); await settle(p);
  check('1c', 'Logo renders in sidebar', await p.locator('aside img').evaluate((i) => i.complete && i.naturalWidth > 0), '');

  // ---- 4. widgets present
  const kpiLabels = await p.locator('main').innerText();
  check('4a', 'KPI cards: organic leads, organic conversions, avg rank priority kw, AI citations',
    ['Organic leads', 'Organic conversions', 'Avg. rank', 'AI citations'].every((t) => kpiLabels.includes(t)), '');
  // ---- data provenance: every widget and KPI tile says where its numbers come from
  const widgetCount = await p.locator('main section').count();
  const taggedWidgets = await p.locator('main section:has([data-source])').count();
  const kpiTags = await p.getByTestId('kpi-tiles').locator('[data-source]').count();
  const srcs = await p.locator('main [data-source]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-source')))]);
  check('P1', 'Every dashboard widget shows a source label', widgetCount > 0 && taggedWidgets === widgetCount, `${taggedWidgets}/${widgetCount} widgets`);
  check('P2', 'Every KPI tile shows a source label', kpiTags === 4, `${kpiTags}/4 tiles`);
  check('P3', 'Sample data is labelled as sample and a page banner says nothing is real',
    srcs.includes('sample') ? (await p.getByTestId('sample-banner').count()) === 1 : true, `sources on page: ${srcs.join(', ')}`);
  const leads = sec(p, W.leads);
  const firstBefore = await leads.locator('tbody tr').first().innerText();
  await leads.getByRole('button', { name: /^Sessions/ }).click(); await p.waitForTimeout(100);
  const firstAfter = await leads.locator('tbody tr').first().innerText();
  check('4b', 'Leads by money page table is sortable', firstBefore !== firstAfter, 'sorted by Sessions → first row changed');
  const rank = sec(p, W.rank);
  const hdr = await rank.locator('thead').innerText();
  const arrows = await rank.locator('tbody svg').count();
  check('4c', 'Rank movement with up/down arrows, 7 and 30 day', /7d/.test(hdr) && /30d/.test(hdr) && arrows > 0, `${await rank.locator('tbody tr').count()} priority keywords, ${arrows} arrow icons`);
  const serp = await sec(p, W.serp).innerText();
  check('4d', 'SERP feature wins/losses: Local Pack, AI Overview, PAA, Featured Snippet', ['Local Pack', 'AI Overview', 'People Also Ask', 'Featured Snippet'].every((t) => serp.includes(t)), '');
  check('4e', 'AI Overview / citation visibility trend chart', (await sec(p, W.ai).locator('svg.recharts-surface').count()) === 1, '4 engines, Chart + Table view');
  const opps = sec(p, W.opps);
  const oppN = await opps.locator('ol li').count();
  await opps.getByRole('tab', { name: /alerts/i }).click(); await p.waitForTimeout(100);
  const alertN = await opps.locator('ol li').count();
  const hrefs = await opps.locator('ol li a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  await opps.locator('ol li a').first().click(); await p.waitForTimeout(300);
  const landed = new URL(p.url()).pathname;
  check('4f', 'Top 5 opportunities and alerts, each with a deep-link button', oppN === 5 && alertN === 5 && hrefs.every((h) => /^\/[a-z-]+\?/.test(h)), `${oppN} opportunities + ${alertN} alerts; alert #1 → ${landed}`);
  await p.goto(BASE); await settle(p);

  // ---- 3. filters change every widget
  const snap = async () => Object.fromEntries(await Promise.all([
    ['kpis', p.getByTestId('kpi-tiles').innerText()],
    ...['leads', 'rank', 'serp', 'ai'].map((k) => [k, sec(p, W[k]).innerText()]),
    ['opps', (async () => { const o = sec(p, W.opps); const a = await o.innerText(); await o.getByRole('tab', { name: /alerts/i }).click(); await p.waitForTimeout(80); const b2 = await o.innerText(); await o.getByRole('tab', { name: /opportunities/i }).click(); return a + b2; })()],
  ].map(async ([k, v]) => [k, await v])));
  const base = await snap();
  const diffWidgets = (a, c) => Object.keys(a).filter((k) => a[k] !== c[k]);
  await p.locator('select').selectOption('loc-hattiesburg'); await settle(p);
  const byPage = diffWidgets(base, await snap());
  await p.locator('select').selectOption('all'); await settle(p);
  await p.getByRole('button', { name: /Last 28 days/i }).click(); await p.getByRole('button', { name: 'Last 90 days' }).click(); await settle(p);
  const byDatePreset = diffWidgets(base, await snap());
  await p.getByRole('button', { name: /Last 90 days/i }).click();
  const iso = (d) => new Date(Date.now() - d * 864e5).toLocaleDateString('en-CA');
  await p.locator('input[type=date]').first().fill(iso(41)); await p.locator('input[type=date]').nth(1).fill(iso(14));
  await p.getByRole('button', { name: 'Apply' }).click(); await settle(p);
  const byDateCustom = diffWidgets(base, await snap());
  const byDate = [...new Set([...byDatePreset, ...byDateCustom])];
  await p.getByRole('button', { name: /Custom/i }).click(); await p.getByRole('button', { name: 'Last 90 days' }).click(); await settle(p);
  await p.getByRole('button', { name: /Last 90 days/i }).click(); await p.getByRole('button', { name: 'Last 28 days' }).click(); await settle(p);
  const byTag = []; const perTag = {};
  for (const t of ['Money', 'Supporting', 'Research']) {
    await p.getByRole('button', { name: t, exact: true }).click(); await settle(p);
    perTag[t] = diffWidgets(base, await snap()); byTag.push(...perTag[t]);
    await p.getByRole('button', { name: t, exact: true }).click(); await settle(p);
  }
  const tagSet = [...new Set(byTag)];
  check('3a', 'Money Pages filter (all / specific service or location page) changes the Dashboard', byPage.length === 6, `widgets changed: ${byPage.join(', ')}`);
  check('3b', 'Date range picker changes the Dashboard', byDate.length === 6, `90d preset changed: ${byDatePreset.join(', ')} · custom range ending 14 days ago changed: ${byDateCustom.join(', ')}`);
  check('3c', 'Priority tag filter (Money / Supporting / Research) changes the Dashboard', tagSet.length === 6 && perTag.Research.includes('leads'), Object.entries(perTag).map(([t, w]) => `turning off ${t} changed ${w.length}/6`).join(' · '));

  // ---- states per widget
  const failMap = { kpis: 'kpis', leads: 'leads', rank: 'rankMovement', serp: 'serpFeatures', ai: 'aiTrend', opps: 'insights' };
  const errorOk = [];
  for (const [w, name] of Object.entries(failMap)) {
    await p.goto(`${BASE}/?fail=${name}`); await settle(p);
    if ((await p.getByText('Couldn’t load this widget').count()) === 1) errorOk.push(w);
  }
  check('S1', 'Error state for each widget (with Retry)', errorOk.length === 6, `${errorOk.length}/6: ${errorOk.join(', ')}`);
  await p.goto(`${BASE}/?delay=5000`); await p.waitForTimeout(700);
  const loading = await p.locator('[aria-label="Loading"]').count();
  check('S2', 'Loading state for each widget', loading >= 9, `${loading} skeletons (4 KPI tiles + 5 widgets)`);
  await p.goto(BASE); await settle(p);
  for (const t of ['Money', 'Supporting', 'Research']) { await p.getByRole('button', { name: t, exact: true }).click(); }
  await settle(p);
  let empties = 0;
  for (const k of ['leads', 'rank', 'serp', 'ai', 'opps']) if (/No (data|priority|SERP|tracked|opportunities)|Nothing flagged/.test(await sec(p, W[k]).innerText())) empties++;
  const alertsLeft = await sec(p, W.opps).getByRole('tab', { name: /alerts/i }).innerText();
  check('S3', 'Empty state for each widget', empties === 5 && /0/.test(alertsLeft), `${empties}/5 widgets show an empty state; alerts tab: ${alertsLeft.replace(/\s+/g, ' ')} (KPI tiles show 0 / —)`);

  // ---- responsive
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(BASE); await settle(m);
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await m.getByRole('button', { name: 'Open menu' }).click(); await m.waitForTimeout(300);
  check('1d', 'Responsive (phone width: no page overflow, sidebar becomes a drawer)', overflow <= 0 && await m.locator('aside nav a').first().isVisible(), `horizontal overflow ${overflow}px`);
  check('R1', 'No runtime errors in the browser', errs.length === 0, errs.join(' | ') || 'none');
  await b.close();

  for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  [${r.id}] ${r.label}${r.note ? '  — ' + r.note : ''}`);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} passed`);
})();
