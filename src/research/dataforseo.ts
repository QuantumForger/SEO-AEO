/**
 * Calls the `dataforseo` Supabase Edge Function (supabase/functions/dataforseo),
 * which holds the DataForSEO login server-side. Numbers come from Google Ads via
 * DataForSEO and are passed through unchanged.
 */
import { supabase } from './supabaseClient';
import type { Location, VolumeReading } from './types';

export interface ReadingsResponse { metrics: VolumeReading[]; cost: number; fetched_at: string }

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase is not connected, so keyword lookups are unavailable.');
  const { data, error } = await supabase.functions.invoke('dataforseo', { body });
  if (error) {
    // FunctionsHttpError carries the function's JSON body in `context`
    const ctx = (error as { context?: Response }).context;
    let msg = error.message;
    if (ctx && typeof ctx.json === 'function') {
      try { msg = (await ctx.json()).error ?? msg; } catch { /* keep default */ }
    }
    throw new Error(msg);
  }
  if (data && typeof data === 'object' && 'error' in data) throw new Error(String((data as { error: unknown }).error));
  return data as T;
}

export const dataForSeo = {
  available: supabase != null,
  /** Google Ads average monthly searches for up to 1000 keywords in one paid request. */
  volumes: (keywords: string[], location: Location) =>
    invoke<ReadingsResponse>({ action: 'volume', keywords, location_code: location.location_code }),
  /** Related keyword ideas from Google Ads for up to 20 seed keywords (one paid request). */
  suggestions: (seeds: string[], location: Location) =>
    invoke<ReadingsResponse>({ action: 'suggestions', seeds, location_code: location.location_code }),
  /** Free: United States + Mississippi locations Google Ads supports. */
  locations: () => invoke<{ locations: Location[] }>({ action: 'locations', state: 'Mississippi' }),
};
