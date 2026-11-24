import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const schema = readFileSync("supabase/schema.sql", "utf8");
const seed = readFileSync("supabase/seed.sql", "utf8");

describe("supabase/schema.sql", () => {
  it("usa comentarios SQL válidos", () => {
    expect(schema.trimStart().startsWith("--")).toBe(true);
    expect(schema).not.toMatch(/^#/m);
  });

  it("define las tablas del modelo", () => {
    for (const table of [
      "users",
      "stores",
      "products",
      "orders",
      "order_items",
      "reservations",
      "visits",
    ]) {
      expect(schema).toContain(`create table if not exists public.${table}`);
    }
  });

  it("incluye funciones atómicas para confirmar y fallar pagos", () => {
    expect(schema).toContain("create or replace function public.ditta_mark_order_paid");
    expect(schema).toContain("create or replace function public.ditta_mark_order_failed");
    expect(schema).toContain("greatest(0, p.stock - oi.quantity)");
    expect(schema).toContain("set status = 'confirmed'");
    expect(schema).toContain("set status = 'cancelled'");
  });

  it("restringe las funciones al service role", () => {
    expect(schema).toContain(
      "revoke all on function public.ditta_mark_order_paid(uuid) from public",
    );
    expect(schema).toContain(
      "grant execute on function public.ditta_mark_order_paid(uuid) to service_role",
    );
  });
});

describe("supabase/seed.sql", () => {
  it("incluye tiendas, productos y usuarios demo", () => {
    expect(seed).toContain("insert into public.stores");
    expect(seed).toContain("insert into public.products");
    expect(seed).toContain("insert into public.users");
    expect(seed).toContain("'admin@ditta.app'");
    expect(seed).toContain("'demo@ditta.app'");
  });

  it("genera hashes compatibles con src/lib/auth.ts", () => {
    expect(seed).toContain("digest('ditta::v1::ditta-admin', 'sha256')");
    expect(seed).toContain("digest('ditta::v1::ditta-store', 'sha256')");
  });
});
