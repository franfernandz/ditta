import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { listProducts, listStores } from "@/lib/data/db";
import { StoreActions } from "@/components/platform/store-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tiendas · Plataforma" };

export default async function PlatformPage() {
  const stores = await listStores();
  const counts = await Promise.all(
    stores.map(async (store) => ({
      storeId: store.id,
      products: (await listProducts(store.id, true)).length,
    })),
  );
  const productCount = new Map(counts.map((entry) => [entry.storeId, entry.products]));

  const active = stores.filter((store) => store.status === "active").length;
  const pending = stores.filter((store) => store.status === "pending").length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tiendas</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Aprovisioná tiendas registradas y controlá su estado.
          </p>
        </div>
        <Link href="/platform/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Crear tienda manualmente
        </Link>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total", value: stores.length },
          { label: "Activas", value: active },
          { label: "Pendientes", value: pending },
        ].map((item) => (
          <div key={item.label} className="card p-5">
            <p className="text-sm text-neutral-500">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold">{item.value}</p>
          </div>
        ))}
      </div>

      {pending > 0 ? (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Hay {pending} {pending === 1 ? "tienda pendiente" : "tiendas pendientes"} de
          aprobación.
        </div>
      ) : null}

      <div className="card mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3">Tienda</th>
              <th className="px-4 py-3">Responsable</th>
              <th className="px-4 py-3">Ítems</th>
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
                  <StoreActions storeId={store.id} status={store.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
