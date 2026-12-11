# Change log

A plain-English record of everything done to this app and the accounts around it, newest first.
Times are Central (America/Chicago). Each code change is a pull request (PR); to undo one, open the PR on GitHub and click **Revert**.

Two kinds of entries:
- **Code**: a change to this repo, with its PR. Undo it with the PR's Revert button.
- **Account**: a setting changed outside the code (GitHub, Vercel, Supabase, DataForSEO, Google). These are not in the code history, so they are recorded here.

## 2026-12-11

- **Code** · PR #6 · Sign-in fix: the app now always uses your Supabase project's address and public key, and ignores Vercel's settings. Why: Supabase's logs showed that no sign-in attempt from the live site ever reached your project, so the live site was using different (wrong) values from Vercel. The sign-in card now shows "Connected to Supabase project jebatngfcwolquvsbykr" and gives plain-English errors (wrong password vs. can't reach Supabase).

## 2026-12-10

- **Code** · PR #5 · The app now has the Supabase address and public key built in, so the live site connects to Supabase without any Vercel settings. (The Vercel settings weren't reaching the live site: checked on 2026-12-10, the live code had no Supabase address in it.) Both values are public by design; your data stays locked behind your login.
- **Code** · PR #5 · Started this change log on `main`.

## 2026-12-09 (early morning)

- **Account** · Supabase · Sign-ups turned off (Authentication → Sign In / Providers), so only accounts you create can sign in. Done by you.
- **Account** · Supabase · Your login created (trey@gcfroofs.com) and auto-confirmed. Done by you; Claude never saw the password.
- **Account** · Supabase · Keyword tables created by running `supabase/migrations/20261207000000_keyword_research.sql` in the SQL Editor (3 tables plus your 6 planned pages, readable only when signed in). Checked twice afterwards.
- **Account** · Supabase · `dataforseo` server function deployed and its `DATAFORSEO_LOGIN` / `DATAFORSEO_PASSWORD` secrets added (done by you earlier). Checked: the deployed code matches the code in this repo.
- **Account** · Claude · Supabase connector connected to Claude (project `jebatngfcwolquvsbykr`), so Claude can check and run Supabase steps directly.

## 2026-12-07 (evening)

- **Code** · PR #4 · Search Console table on the Keywords page and the `gsc` server function. *Still open at time of writing.*
- **Account** · Vercel · Project imported from GitHub, live at https://gcfrdigitalwarfare.vercel.app. Every merge to `main` now goes live, and every PR gets a preview link. Vercel's Supabase add-on was skipped on purpose.
- **Code** · PR #3 · Every number now shows where it comes from. Dashboard boxes say "Sample data · not real", with a banner at the top.
- **Account** · GitHub · Default branch switched from `claude/project-thread-ah24vs` to `main`.
- **Code** · PR #2 · Added `vercel.json` so the app can be hosted on Vercel and page links work on refresh.
- **Account** · DataForSEO · Account verified. A test lookup (3 keywords, Mississippi) returned real Google Ads volumes and cost $0.09 of the $1 trial credit.
- **Code** · PR #1 · Keyword Research workspace (Supabase storage + DataForSEO lookups).

## 2026-12-07 (morning)

- **Code** · First version of the dashboard (all sample data), first pushed to GitHub.
