import type { LoginAttempt } from "@/lib/types";
import {
  mapLoginAttempt,
  toLoginAttemptInsert,
  type LoginAttemptRow,
} from "../supabase-mappers";
import { ensure, getClient } from "./client";

export async function getLoginAttempt(
  key: string,
): Promise<LoginAttempt | null> {
  const { data, error } = await getClient()
    .from("login_attempts")
    .select("*")
    .eq("key", key)
    .maybeSingle();

  ensure(error, "No pudimos leer los intentos de login.");
  return data ? mapLoginAttempt(data as LoginAttemptRow) : null;
}

export async function saveLoginAttempt(
  attempt: LoginAttempt,
): Promise<void> {
  const { error } = await getClient()
    .from("login_attempts")
    .upsert(toLoginAttemptInsert(attempt), { onConflict: "key" });

  ensure(error, "No pudimos guardar los intentos de login.");
}

export async function deleteLoginAttempt(key: string): Promise<void> {
  const { error } = await getClient()
    .from("login_attempts")
    .delete()
    .eq("key", key);

  ensure(error, "No pudimos limpiar los intentos de login.");
}

export async function deleteLoginAttemptsBefore(
  cutoff: string,
): Promise<number> {
  const { data, error } = await getClient()
    .from("login_attempts")
    .delete()
    .lt("updated_at", cutoff)
    .select("key");

  ensure(error, "No pudimos limpiar los intentos de login vencidos.");
  return data?.length ?? 0;
}
