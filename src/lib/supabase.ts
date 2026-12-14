import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function normalizeSupabaseUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/\/(rest|auth|storage|functions)\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

export function normalizeSupabaseKey(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/^(key|bearer)\s+/i, '').trim();
}

const supabaseUrl = normalizeSupabaseUrl(
  import.meta.env?.VITE_SUPABASE_URL as string | undefined
);
const supabaseAnonKey = normalizeSupabaseKey(
  (import.meta.env?.VITE_SUPABASE_ANON_KEY ||
    import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined
);

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
