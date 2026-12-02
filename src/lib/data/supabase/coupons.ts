import type { Coupon } from "@/lib/types";
import type { CouponInput, CouponPatch } from "../inputs";
import {
  normalizeCouponCode,
  validateCouponCode,
  validateCouponDraft,
} from "@/lib/coupons";
import {
  mapCoupon,
  toCouponInsert,
  toCouponPatch,
  type CouponRow,
} from "../supabase-mappers";
import { ensure, ensureUnique, getClient, isUuid } from "./client";

export async function listCoupons(storeId: string): Promise<Coupon[]> {
  const { data, error } = await getClient()
    .from("coupons")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  ensure(error, "No pudimos leer los cupones.");
  return ((data ?? []) as CouponRow[]).map(mapCoupon);
}

export async function getCoupon(id: string): Promise<Coupon | null> {
  if (!isUuid(id)) return null;

  const { data, error } = await getClient()
    .from("coupons")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer el cupón.");
  return data ? mapCoupon(data as CouponRow) : null;
}

export async function getCouponByCode(
  storeId: string,
  code: string,
): Promise<Coupon | null> {
  const { data, error } = await getClient()
    .from("coupons")
    .select("*")
    .eq("store_id", storeId)
    .eq("code", normalizeCouponCode(code))
    .maybeSingle();

  ensure(error, "No pudimos leer el cupón.");
  return data ? mapCoupon(data as CouponRow) : null;
}

export async function createCoupon(input: CouponInput): Promise<Coupon> {
  const code = normalizeCouponCode(input.code);
  const productIds = [...new Set(input.productIds ?? [])];

  const validationError = validateCouponDraft({
    code,
    discountType: input.discountType,
    discountValue: input.discountValue,
    scope: input.scope,
    productIds,
    expiresAt: input.expiresAt ?? null,
    maxUses: input.maxUses ?? null,
  });

  if (validationError) throw new Error(validationError);

  const { data, error } = await getClient()
    .from("coupons")
    .insert(toCouponInsert({ ...input, code }))
    .select("*")
    .single();

  ensureUnique(
    error,
    "Ya existe un cupón con ese código en la tienda.",
    "No pudimos crear el cupón.",
  );

  return mapCoupon(data as CouponRow);
}

export async function updateCoupon(
  id: string,
  patch: CouponPatch,
): Promise<Coupon> {
  if (patch.code) {
    const codeError = validateCouponCode(normalizeCouponCode(patch.code));
    if (codeError) throw new Error(codeError);
  }

  const { data, error } = await getClient()
    .from("coupons")
    .update(toCouponPatch(patch))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  ensureUnique(
    error,
    "Ya existe un cupón con ese código en la tienda.",
    "No pudimos actualizar el cupón.",
  );

  if (!data) throw new Error("Cupón no encontrado");
  return mapCoupon(data as CouponRow);
}

export async function setCouponActive(
  id: string,
  active: boolean,
): Promise<Coupon> {
  return updateCoupon(id, { active });
}
