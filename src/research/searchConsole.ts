/**
 * Calls the `gsc` Supabase Edge Function (supabase/functions/gsc), which reads
 * Google Search Console with a service account kept server-side. Numbers are
 * passed through exactly as Search Console reports them.
 */
import { supabase } from './supabaseClient';

export interface GscRow { key: string; clicks: number; impressions: number; ctr: number; position: number }
export interface GscReport { site: string; dimension: 'query' | 'page'; start_date: string; end_date: string; rows: GscRow[]; fetched_at: string }

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase is not connected, so Search Console is unavailable.');
  const { data, error } = await supabase.functions.invoke('gsc', { body });
  if (error) {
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

export const searchConsole = {
  available: supabase != null,
  report: (dimension: 'query' | 'page', days = 28) => invoke<GscReport>({ action: 'queries', dimension, days }),
};
