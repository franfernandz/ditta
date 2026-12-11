import type { SessionInput } from "../inputs";
import type { UserSession } from "@/lib/types";
import {
  mapSession,
  toSessionInsert,
  type SessionRow,
} from "../supabase-mappers";
import { ensure, getClient } from "./client";

export async function createSession(
  input: SessionInput,
): Promise<UserSession> {
  const { data, error } = await getClient()
    .from("sessions")
    .insert(toSessionInsert(input))
    .select("*")
    .single();

  ensure(error, "No pudimos crear la sesión.");
  return mapSession(data as SessionRow);
}

export async function getSessionById(id: string): Promise<UserSession | null> {
  const { data, error } = await getClient()
    .from("sessions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer la sesión.");
  return data ? mapSession(data as SessionRow) : null;
}

export async function deleteSession(id: string): Promise<void> {
  const { error } = await getClient()
    .from("sessions")
    .delete()
    .eq("id", id);

  ensure(error, "No pudimos cerrar la sesión.");
}

export async function deleteSessionsForUser(userId: string): Promise<void> {
  const { error } = await getClient()
    .from("sessions")
    .delete()
    .eq("user_id", userId);

  ensure(error, "No pudimos revocar las sesiones del usuario.");
}

export async function deleteExpiredSessions(now?: string): Promise<number> {
  const { data, error } = await getClient()
    .from("sessions")
    .delete()
    .lt("expires_at", now ?? new Date().toISOString())
    .select("id");

  ensure(error, "No pudimos limpiar las sesiones vencidas.");
  return data?.length ?? 0;
}
