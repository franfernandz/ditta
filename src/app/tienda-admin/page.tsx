import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { listProducts, listStores } from "@/lib/data/db";
import { countTrialProducts } from "@/lib/plan";
import { StoreActions } from "@/components/tienda-admin/store-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tiendas · Plataforma" };

export default async function PlatformPage() {
  const stores = await listStores();
  const counts = await Promise.all(
    stores.map(async (store) => ({
      storeId: store.id,
      products: countTrialProducts(await listProducts(store.id, true)),
    })),
  );
  const productCount = new Map(counts.map((entry) => [entry.storeId, entry.products]));

  const active = stores.filter((store) => store.status === "active").length;
  const premium = stores.filter((store) => store.plan === "pro").length;
  const suspended = stores.filter(
    (store) => store.status === "suspended",
  ).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tiendas</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Supervisá las tiendas registradas, otorgá Premium y suspendé las que
            lo necesiten.
          </p>
        </div>
        <Link href="/tienda-admin/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Crear tienda manualmente
        </Link>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total", value: stores.length },
          { label: "Activas", value: active },
          { label: "Premium", value: premium },
          { label: "Suspendidas", value: suspended },
        ].map((item) => (
          <div key={item.label} className="card p-5">
            <p className="text-sm text-neutral-500">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="card mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3">Tienda</th>
              <th className="px-4 py-3">Responsable</th>
              <th className="px-4 py-3">Ítems</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {stores.map((store) => (
              <tr key={store.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div>
                      <p className="font-medium">{store.name}</p>
                      <p className="text-xs text-neutral-500">Ditta/{store.slug}</p>
                    </div>
                    <Link
                      href={`/${store.slug}`}
                      target="_blank"
                      className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                      aria-label={`Ver ${store.name}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </td>
                <td className="px-4 py-3 text-neutral-600">
                  {store.ownerEmail ?? store.email ?? "—"}
                </td>
                <td className="px-4 py-3 text-neutral-600">
                  {productCount.get(store.id) ?? 0}
                </td>
                <td className="px-4 py-3">
                  <span
                    title={
                      store.plan === "pro"
                        ? "Ditta Pro activado manualmente, sin suscripción"
                        : "Período de prueba"
                    }
                    className={
                      store.plan === "pro"
                        ? "rounded-full bg-neutral-900 px-2 py-0.5 text-xs font-medium text-white"
                        : "rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700"
                    }
                  >
                    {store.plan === "pro" ? "Premium" : "Trial"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={
                      store.status === "active"
                        ? "rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
                        : store.status === "pending"
                          ? "rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700"
                          : "rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700"
                    }
                  >
                    {store.status === "active"
                      ? "Activa"
                      : store.status === "pending"
                        ? "Pendiente"
                        : "Suspendida"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <StoreActions
                    storeId={store.id}
                    status={store.status}
                    plan={store.plan}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 px-1 text-xs text-neutral-500">
        Premium equivale al plan Ditta Pro y se activa manualmente desde acá, sin
        suscripción ni cobro. Usalo para sorteos o tiendas que decidas bonificar.
      </p>
    </div>
  );
}
