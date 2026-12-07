import Link from "next/link";
import { BarChart3, CalendarClock, ShoppingBag, Wallet } from "lucide-react";
import { requireStore } from "@/lib/session";
import {
  getAnalytics,
  getStoreById,
  listOrders,
  listProducts,
  listReservations,
} from "@/lib/data/db";
import { formatARS } from "@/lib/currency";
import { formatStoreDateTime } from "@/lib/dates";
import type { OrderStatus } from "@/lib/types";
import { ConfirmTransferButton } from "@/components/admin/confirm-transfer-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analítica" };

const STATUS_LABEL: Record<OrderStatus, { label: string; className: string }> = {
  pending_payment: {
    label: "Pendiente",
    className: "bg-amber-50 text-amber-700",
  },
  paid: { label: "Pagado", className: "bg-emerald-50 text-emerald-700" },
  failed: { label: "Fallido", className: "bg-red-50 text-red-700" },
  cancelled: { label: "Cancelado", className: "bg-neutral-100 text-neutral-600" },
};

export default async function AdminAnalyticsPage() {
  const session = await requireStore();
  const [analytics, orders, products, reservations, store] = await Promise.all([
    getAnalytics(session.storeId),
    listOrders(session.storeId),
    listProducts(session.storeId, true),
    listReservations(session.storeId),
    getStoreById(session.storeId),
  ]);

  const productNames = new Map(products.map((product) => [product.id, product.name]));
  const now = Date.now();
  const upcoming = reservations
    .filter(
      (reservation) =>
        (reservation.status === "confirmed" || reservation.status === "selected") &&
        new Date(reservation.slotStart).getTime() > now,
    )
    .sort(
      (a, b) =>
        new Date(a.slotStart).getTime() - new Date(b.slotStart).getTime(),
    )
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analítica</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Visitas de browsers únicos, ventas confirmadas y próximos turnos.
        </p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Visitas",
            value: String(analytics.visits),
            hint: "Browsers que recorrieron la tienda",
            icon: BarChart3,
          },
          {
            label: "Ventas",
            value: String(analytics.orders),
            hint: "Pedidos con pago confirmado",
            icon: ShoppingBag,
          },
          {
            label: "Facturado",
            value: formatARS(analytics.revenueCents),
            hint: "Total cobrado en Mercado Pago y transferencias",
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

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Pedidos recientes</h2>
        {orders.length === 0 ? (
          <p className="card mt-3 p-6 text-center text-sm text-neutral-600">
            Todavía no hay pedidos. Compartí el link de tu tienda para empezar a
            vender.
          </p>
        ) : (
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Pedido</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Pago</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {orders.slice(0, 15).map((order) => {
                  const status = STATUS_LABEL[order.status];
                  const isTransfer = order.paymentMethod === "transfer";
                  return (
                    <tr key={order.id}>
                      <td className="px-4 py-3 font-medium">
                        {store ? (
                          <Link
                            href={`/${store.slug}/order/${order.id}`}
                            className="underline-offset-2 hover:underline"
                          >
                            #{order.id.slice(0, 8).toUpperCase()}
                          </Link>
                        ) : (
                          <>#{order.id.slice(0, 8).toUpperCase()}</>
                        )}
                        <span className="ml-2 text-xs font-normal text-neutral-500">
                          {order.items.length} ítems
                        </span>
                        {order.shipping ? (
                          <span className="ml-2 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
                            {order.shipping.importedAt
                              ? "Envío importado"
                              : "Envío MiCorreo"}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <p>{order.customerName}</p>
                        <p className="text-xs text-neutral-500">
                          {order.customerEmail}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-neutral-600">
                        {formatStoreDateTime(order.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            isTransfer
                              ? "rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700"
                              : "rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600"
                          }
                        >
                          {isTransfer ? "Transferencia" : "Mercado Pago"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatARS(order.totalCents)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isTransfer && order.status === "pending_payment" ? (
                          <ConfirmTransferButton orderId={order.id} />
                        ) : (
                          <span className="text-xs text-neutral-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Próximos turnos</h2>
        {upcoming.length === 0 ? (
          <p className="card mt-3 p-6 text-center text-sm text-neutral-600">
            No hay turnos reservados próximamente.
          </p>
        ) : (
          <div className="card mt-3 divide-y divide-neutral-200">
            {upcoming.map((reservation) => (
              <div
                key={reservation.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-neutral-400" />
                  <span className="font-medium">
                    {productNames.get(reservation.productId) ?? "Servicio"}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-neutral-600">
                  <span>{formatStoreDateTime(reservation.slotStart)}</span>
                  <span
                    className={
                      reservation.status === "confirmed"
                        ? "rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
                        : "rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700"
                    }
                  >
                    {reservation.status === "confirmed"
                      ? "Confirmado"
                      : "Pendiente de pago"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="mt-6 text-sm text-neutral-500">
        ¿Querés un resumen conversacional?{" "}
        <Link href="/admin" className="font-medium text-neutral-900 underline">
          Pedíselo a Ditta
        </Link>
        .
      </p>
    </div>
  );
}
