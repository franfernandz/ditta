import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isSupabaseConfigured } from "@/lib/data/supabase-db";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("DITTA_DATA_BACKEND", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isSupabaseConfigured", () => {
  it("usa JSON cuando no hay credenciales", () => {
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("no activa Supabase con una sola credencial", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("activa Supabase con URL y service role key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("ignora credenciales vacías o con espacios", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "   ");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("permite forzar JSON aunque haya credenciales", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    vi.stubEnv("DITTA_DATA_BACKEND", "json");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("permite forzar Supabase para fallar rápido sin credenciales", () => {
    vi.stubEnv("DITTA_DATA_BACKEND", "supabase");
    expect(isSupabaseConfigured()).toBe(true);
  });
});
