import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = "NEXT_PUBLIC_SUPABASE_URL";
const SERVICE_KEY = "SUPABASE_SERVICE_ROLE_KEY";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isSupabaseConfigured(): boolean {
  const backend = process.env.DITTA_DATA_BACKEND?.trim().toLowerCase();

  if (backend === "json") return false;

  const url = process.env[SUPABASE_URL]?.trim();
  const key = process.env[SERVICE_KEY]?.trim();

  if (backend === "supabase") return true;
  return Boolean(url && key);
}

let cached: SupabaseClient | null = null;

export function getClient(): SupabaseClient {
  if (cached) return cached;

  const url = process.env[SUPABASE_URL]?.trim();
  const key = process.env[SERVICE_KEY]?.trim();

  if (!url || !key) {
    throw new Error(
      "Supabase no está configurado. Definí NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY, o usá DITTA_DATA_BACKEND=json.",
    );
  }

  cached = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cached;
}

export interface SupabaseError {
  message: string;
  code?: string;
}

export function ensure(error: SupabaseError | null, fallback: string): void {
  if (error) throw new Error(error.message || fallback);
}

export function ensureUnique(
  error: SupabaseError | null,
  message: string,
  fallback: string,
): void {
  if (error?.code === "23505") throw new Error(message);
  ensure(error, fallback);
}

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
