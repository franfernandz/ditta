import { redirect } from "next/navigation";
import { requireStore } from "@/lib/session";
import { getStoreById, listOrders, listProducts } from "@/lib/data/db";
import { countTrialProducts, countTrialSales } from "@/lib/plan";
import { SettingsForm } from "@/components/admin/settings-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ajustes" };

export default async function AdminSettingsPage() {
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
          mpConnected: Boolean(store.mpAccessToken),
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
