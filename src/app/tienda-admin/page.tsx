import Link from "next/link";
import {
  BarChart3,
  ExternalLink,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { getPlatformAnalytics, listStores } from "@/lib/data/db";
import { formatARS } from "@/lib/currency";
import { StoreActions } from "@/components/tienda-admin/store-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tiendas · Plataforma" };

export default async function PlatformPage() {
  const [stores, analytics] = await Promise.all([
    listStores(),
    getPlatformAnalytics(),
  ]);

  const funnel = [
    { label: "Tiendas registradas", value: analytics.funnel.registered },
    { label: "Perfil completo", value: analytics.funnel.profileComplete },
    { label: "Primer producto", value: analytics.funnel.firstProduct },
    { label: "Primera venta", value: analytics.funnel.firstPaidOrder },
  ];
  const funnelBase = Math.max(1, analytics.funnel.registered);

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
          { label: "Activas", value: analytics.stores.active },
          { label: "Premium", value: analytics.stores.pro },
          { label: "Suspendidas", value: analytics.stores.suspended },
        ].map((item) => (
          <div key={item.label} className="card p-5">
            <p className="text-sm text-neutral-500">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold">{item.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-8" aria-label="Actividad comercial">
        <h2 className="text-lg font-semibold">Actividad comercial</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Foto agregada de todas las tiendas, sin credenciales ni datos
          personales de compradores.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Con catálogo publicado",
              value: analytics.funnel.firstProduct,
              hint: "Tiendas con al menos un ítem activo",
              icon: Package,
            },
            {
              label: "Ítems publicados",
              value: analytics.catalog.publishedProducts,
              hint: `De ${analytics.catalog.totalProducts} ítems creados`,
              icon: BarChart3,
            },
            {
              label: "Pedidos pagados",
              value: analytics.commerce.paidOrders,
              hint: `${analytics.commerce.pendingOrders} pendientes de pago`,
              icon: ShoppingBag,
            },
            {
              label: "Facturado",
              value: formatARS(analytics.commerce.revenueCents),
              hint: "Suma de pedidos pagados",
              icon: Wallet,
            },
          ].map(({ label, value, hint, icon: Icon }) => (
            <div key={label} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-neutral-500">{label}</p>
                <Icon className="h-4 w-4 text-neutral-400" />
              </div>
              <p className="mt-2 text-2xl font-semibold">{value}</p>
              <p className="mt-1 text-xs text-neutral-500">{hint}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8" aria-label="Embudo de activación">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Embudo de activación</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Cuántos vendedores avanzan desde el registro hasta su primera
              venta.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="inline-flex items-center gap-1.5 text-neutral-600">
              <TrendingUp className="h-4 w-4" />
              Conversión visitas → ventas:{" "}
              <strong className="text-neutral-900">
                {analytics.traffic.conversionRate}%
              </strong>
            </span>
            <span className="text-neutral-600">
              Trial → Premium:{" "}
              <strong className="text-neutral-900">
                {analytics.trialToPremium.rate}%
              </strong>
            </span>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {funnel.map((stage, index) => {
            const percent = Math.round((stage.value / funnelBase) * 100);
            return (
              <div key={stage.label} className="card p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                  {index + 1}. {stage.label}
                </p>
                <p className="mt-1 text-2xl font-semibold">{stage.value}</p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-neutral-900"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  {percent}% de las tiendas registradas
                </p>
              </div>
            );
          })}
        </div>

        <p className="mt-2 px-1 text-xs text-neutral-500">
          {analytics.traffic.uniqueVisitors} visitantes únicos ·{" "}
          {analytics.commerce.orders} pedidos ·{" "}
          {analytics.commerce.upcomingReservations} turnos próximos ·{" "}
          {analytics.stores.newLast30Days} tiendas nuevas en 30 días.
        </p>
      </section>

      <div className="card mt-8 overflow-x-auto">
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
                  {analytics.catalog.storeItems[store.id] ?? 0}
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
