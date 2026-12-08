import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Null until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in .env.local */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

/**
 * Test-only storage in the browser (localStorage). Turned on with VITE_KEYWORD_STORE=local.
 * The UI shows a clear banner when it is on, because nothing is saved to Supabase.
 */
export const useLocalTestStore = import.meta.env.VITE_KEYWORD_STORE === 'local';
