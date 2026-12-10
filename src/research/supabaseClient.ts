import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Frontline's Supabase project. Both values are PUBLIC by design: Supabase's
// "anon" key is meant to sit in the browser, and every table is locked with
// row-level security so only a signed-in user can read or change anything
// (sign-ups are turned off, so only accounts you create can sign in).
// They're written here so the live site works without any Vercel settings.
// VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (in .env.local or Vercel) still
// override them, e.g. to point a copy of the app at a different project.
const PUBLIC_SUPABASE_URL = 'https://jebatngfcwolquvsbykr.supabase.co';
const PUBLIC_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplYmF0bmdmY3dvbHF1dnNieWtyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NDMxMzEsImV4cCI6MjExMjExOTEzMX0.qFz88udRvfI8w6mYQewNLFCKc0akme1TfyuOIu6gPOE';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || PUBLIC_SUPABASE_URL;
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || PUBLIC_SUPABASE_ANON_KEY;

/** The app's Supabase connection (always set; see the note above). */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

/**
 * Test-only storage in the browser (localStorage). Turned on with VITE_KEYWORD_STORE=local.
 * The UI shows a clear banner when it is on, because nothing is saved to Supabase.
 */
export const useLocalTestStore = import.meta.env.VITE_KEYWORD_STORE === 'local';
