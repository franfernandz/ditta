import { redirect } from "next/navigation";
import { requireStore } from "@/lib/session";
import { getStoreById, listOrders, listProducts } from "@/lib/data/db";
import { hasMpConnection } from "@/lib/mercadopago-token";
import { isMpOAuthConfigured } from "@/lib/mercadopago-oauth";
import { countTrialProducts, countTrialSales } from "@/lib/plan";
import { SettingsForm } from "@/components/admin/settings-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ajustes" };

type MpNotice = { kind: "success" | "error"; text: string } | null;

function mpNotice(mp?: string, reason?: string): MpNotice {
  if (mp === "connected") {
    return {
      kind: "success",
      text: "Mercado Pago conectado. Ya podés cobrar con Checkout.",
    };
  }

  if (mp === "unavailable") {
    return {
      kind: "error",
      text: "La conexión con Mercado Pago no está configurada en el servidor. Usá el token manual o completá las variables MP_* en el entorno.",
    };
  }

  if (mp !== "error") return null;

  const messages: Record<string, string> = {
    state:
      "La autorización expiró o no es válida. Intentá conectar Mercado Pago de nuevo.",
    denied: "Cancelaste la autorización en Mercado Pago.",
    exchange: "Mercado Pago rechazó la autorización. Intentá de nuevo.",
    save: "Autorizaste la cuenta, pero no pudimos guardar la conexión. Aplicá la migración de Supabase e intentá de nuevo.",
    code: "Mercado Pago no devolvió un código de autorización.",
  };

  return {
    kind: "error",
    text:
      messages[reason ?? ""] ??
      "No pudimos conectar Mercado Pago. Intentá de nuevo.",
  };
}

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ mp?: string; reason?: string }>;
}) {
  const params = await searchParams;
  const session = await requireStore();
  const [store, products, orders] = await Promise.all([
    getStoreById(session.storeId),
    listProducts(session.storeId, true),
    listOrders(session.storeId),
  ]);

  if (!store) redirect("/login");

  return (
    <div className="mx-auto max-w-3xl">
      <SettingsForm
        initial={{
          name: store.name,
          slug: store.slug,
          profile: store.profile,
          photoUrl: store.photoUrl ?? "",
          address: store.address,
          category: store.category,
          neighborhood: store.neighborhood,
          province: store.province,
          contact: store.contact,
          whatsapp: store.whatsapp,
          email: store.email ?? "",
          deliveryNotes: store.deliveryNotes ?? "",
          reserveOnHolidays: store.reserveOnHolidays,
          transferAlias: store.transferAlias ?? "",
          transferDiscountPercent: store.transferDiscountPercent,
          mpConnected: hasMpConnection(store),
          mpConnectionStatus: store.mpConnectionStatus,
          mpOauthAvailable: isMpOAuthConfigured(),
          mpNotice: mpNotice(params.mp, params.reason),
          plan: store.plan,
          trialProducts: countTrialProducts(products),
          trialSales: countTrialSales(orders),
          miCorreoEnabled: store.miCorreoEnabled,
          miCorreoEnvironment: store.miCorreoEnvironment,
          miCorreoCustomerId: store.miCorreoCustomerId ?? "",
          miCorreoUser: store.miCorreoUser ?? "",
          miCorreoHasPassword: Boolean(store.miCorreoPassword),
          miCorreoOriginPostalCode: store.miCorreoOriginPostalCode ?? "",
          packageWeightGrams: store.packageWeightGrams,
          packageHeightCm: store.packageHeightCm,
          packageWidthCm: store.packageWidthCm,
          packageLengthCm: store.packageLengthCm,
        }}
      />
    </div>
  );
}
