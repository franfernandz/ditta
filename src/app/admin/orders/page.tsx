import Link from "next/link";
import { ClipboardList, Clock3 } from "lucide-react";
import { requireStore } from "@/lib/session";
import { getStoreById, listOrders } from "@/lib/data/db";
import { formatARS } from "@/lib/currency";
import { formatStoreDateTime } from "@/lib/dates";
import { ORDER_STATUS_LABELS } from "@/lib/order-status";
import type { Order } from "@/lib/types";
import { ConfirmTransferButton } from "@/components/admin/confirm-transfer-button";
import { CancelOrderButton } from "@/components/admin/cancel-order-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos" };

type OrderFilter =
  | "todos"
  | "pendientes-transferencia"
  | "pagados"
  | "fallidos-cancelados";

const FILTERS: Array<{
  id: OrderFilter;
  label: string;
  href: string;
  match: (order: Order) => boolean;
}> = [
  {
    id: "todos",
    label: "Todos",
    href: "/admin/orders",
    match: () => true,
  },
  {
    id: "pendientes-transferencia",
    label: "Pendientes de transferencia",
    href: "/admin/orders?estado=pendientes-transferencia",
    match: (order) =>
      order.paymentMethod === "transfer" && order.status === "pending_payment",
  },
  {
    id: "pagados",
    label: "Pagados",
    href: "/admin/orders?estado=pagados",
    match: (order) => order.status === "paid",
  },
  {
    id: "fallidos-cancelados",
    label: "Fallidos y cancelados",
    href: "/admin/orders?estado=fallidos-cancelados",
    match: (order) => order.status === "failed" || order.status === "cancelled",
  },
];

function parseFilter(value: string | undefined): OrderFilter {
  return FILTERS.some((filter) => filter.id === value)
    ? (value as OrderFilter)
    : "todos";
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const session = await requireStore();
  const [orders, store, params] = await Promise.all([
    listOrders(session.storeId),
    getStoreById(session.storeId),
    searchParams,
  ]);

  const activeFilter = parseFilter(params.estado);
  const filter = FILTERS.find((entry) => entry.id === activeFilter) ?? FILTERS[0];
  const visibleOrders = orders.filter(filter.match);
  const pendingTransfers = orders.filter(
    (order) =>
      order.paymentMethod === "transfer" && order.status === "pending_payment",
  ).length;

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pedidos</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Todos los pedidos de tu tienda. Confirmá o cancelá las transferencias
          cuando verifiques el pago.
        </p>
      </div>

      {pendingTransfers > 0 ? (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Clock3 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Tenés{" "}
            <strong>
              {pendingTransfers}{" "}
              {pendingTransfers === 1
                ? "transferencia pendiente"
                : "transferencias pendientes"}
            </strong>
            . Revisá que el dinero haya llegado antes de confirmar el pedido.
          </p>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        {FILTERS.map((entry) => {
          const count = orders.filter(entry.match).length;
          const active = entry.id === activeFilter;
          return (
            <Link
              key={entry.id}
              href={entry.href}
              className={
                active
                  ? "inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white"
                  : "inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              }
            >
              {entry.label}
              <span
                className={
                  active
                    ? "rounded-full bg-white/20 px-1.5 text-xs"
                    : "rounded-full bg-neutral-100 px-1.5 text-xs text-neutral-600"
                }
              >
                {count}
              </span>
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <p className="card mt-5 p-6 text-center text-sm text-neutral-600">
          Todavía no hay pedidos. Compartí el link de tu tienda para empezar a
          vender.
        </p>
      ) : visibleOrders.length === 0 ? (
        <p className="card mt-5 flex flex-col items-center gap-2 p-6 text-center text-sm text-neutral-600">
          <ClipboardList className="h-5 w-5 text-neutral-400" />
          No hay pedidos en esta categoría.
        </p>
      ) : (
        <div className="card mt-5 overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3">Pedido</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Pago</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {visibleOrders.map((order) => {
                const status = ORDER_STATUS_LABELS[order.status];
                const isTransfer = order.paymentMethod === "transfer";
                const canReview = isTransfer && order.status === "pending_payment";
                const paidByTransfer = isTransfer && order.status === "paid";
                const hasDigital = order.items.some((item) =>
                  Boolean(item.digitalFilePath),
                );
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
                      {hasDigital ? (
                        <span
                          className={
                            paidByTransfer
                              ? "ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800"
                              : "ml-2 rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700"
                          }
                          title={
                            paidByTransfer
                              ? "Pedido con productos digitales pagado por transferencia"
                              : "Pedido con productos digitales"
                          }
                        >
                          {paidByTransfer
                            ? "Digital · Transferencia"
                            : "Digital"}
                        </span>
                      ) : null}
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
                    <td className="px-4 py-3">
                      {canReview ? (
                        <div className="flex items-start justify-end gap-2">
                          <ConfirmTransferButton orderId={order.id} />
                          <CancelOrderButton orderId={order.id} />
                        </div>
                      ) : (
                        <p className="text-right text-xs text-neutral-400">—</p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
