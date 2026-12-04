import type { User } from "@/lib/types";
import {
  mapUser,
  toUserInsert,
  type UserRow,
} from "../supabase-mappers";
import { ensure, ensureUnique, getClient } from "./client";

export async function listUsers(): Promise<User[]> {
  const { data, error } = await getClient()
    .from("users")
    .select("*")
    .order("created_at");

  ensure(error, "No pudimos leer los usuarios.");
  return ((data ?? []) as UserRow[]).map(mapUser);
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const normalized = email.trim().toLowerCase();
  const { data, error } = await getClient()
    .from("users")
    .select("*")
    .eq("email", normalized)
    .maybeSingle();

  ensure(error, "No pudimos leer el usuario.");
  return data ? mapUser(data as UserRow) : null;
}

export async function getUserById(id: string): Promise<User | null> {
  const { data, error } = await getClient()
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer el usuario.");
  return data ? mapUser(data as UserRow) : null;
}

export async function createUser(
  input: Omit<User, "id" | "createdAt">,
): Promise<User> {
  const { data, error } = await getClient()
    .from("users")
    .insert(toUserInsert(input))
    .select("*")
    .single();

  ensureUnique(
    error,
    "Ya existe una cuenta con ese email.",
    "No pudimos crear la cuenta.",
  );

  return mapUser(data as UserRow);
}

export async function updateUserPassword(
  id: string,
  passwordHash: string,
): Promise<User> {
  const { data, error } = await getClient()
    .from("users")
    .update({ password_hash: passwordHash })
    .eq("id", id)
    .select("*")
    .single();

  ensure(error, "No pudimos actualizar la contraseña.");
  return mapUser(data as UserRow);
}
