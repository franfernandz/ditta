import { redirect } from "next/navigation";
import { requireStore } from "@/lib/session";
import { getStoreById } from "@/lib/data/db";
import { SettingsForm } from "@/components/admin/settings-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ajustes" };

export default async function AdminSettingsPage() {
  const session = await requireStore();
  const store = await getStoreById(session.storeId);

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
          contact: store.contact,
          whatsapp: store.whatsapp,
          email: store.email ?? "",
          deliveryNotes: store.deliveryNotes ?? "",
          reserveOnHolidays: store.reserveOnHolidays,
          transferAlias: store.transferAlias ?? "",
          transferDiscountPercent: store.transferDiscountPercent,
          mpConnected: Boolean(store.mpAccessToken),
        }}
      />
    </div>
  );
}
