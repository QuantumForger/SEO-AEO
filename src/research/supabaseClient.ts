import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Frontline's Supabase project. Both values are PUBLIC by design: Supabase's
// "anon" key is meant to sit in the browser, and every table is locked with
// row-level security so only a signed-in user can read or change anything
// (sign-ups are turned off, so only accounts you create can sign in).
//
// They are fixed here ON PURPOSE and Vercel settings are ignored: on
// 2026-12-10 the live site was built with Vercel values that never reached
// this project (no sign-in attempt ever showed up in Supabase's logs).
// To point a local copy at another project, set VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY in .env.local; they only apply in `npm run dev`.
export const SUPABASE_URL = 'https://jebatngfcwolquvsbykr.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplYmF0bmdmY3dvbHF1dnNieWtyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NDMxMzEsImV4cCI6MjExMjExOTEzMX0.qFz88udRvfI8w6mYQewNLFCKc0akme1TfyuOIu6gPOE';

const devUrl = import.meta.env.DEV ? (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() : undefined;
const devKey = import.meta.env.DEV ? (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() : undefined;
const url = devUrl && devKey ? devUrl : SUPABASE_URL;
const anonKey = devUrl && devKey ? devKey : SUPABASE_ANON_KEY;

/** Which Supabase project the app talks to, e.g. "jebatngfcwolquvsbykr" (shown on the sign-in card). */
export const supabaseProjectRef = new URL(url).hostname.split('.')[0];

/** The app's Supabase connection (always set; see the note above). */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

/**
 * Test-only storage in the browser (localStorage). Turned on with VITE_KEYWORD_STORE=local.
 * The UI shows a clear banner when it is on, because nothing is saved to Supabase.
 */
export const useLocalTestStore = import.meta.env.VITE_KEYWORD_STORE === 'local';
