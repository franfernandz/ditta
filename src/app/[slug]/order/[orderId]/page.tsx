import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { getOrder, getStoreBySlug } from "@/lib/data/db";
import { formatARS } from "@/lib/currency";
import { formatStoreDateTime } from "@/lib/dates";
import { isDemoMode } from "@/lib/demo";
import { OrderActions } from "@/components/store/order-actions";

export const dynamic = "force-dynamic";

const STATUS_META = {
  pending_payment: {
    label: "Pendiente de pago",
    className: "bg-amber-50 text-amber-800",
    icon: Clock,
    description:
      "Todavía no recibimos la confirmación del pago. Si ya pagaste, actualizá el estado en unos minutos.",
  },
  paid: {
    label: "Pago confirmado",
    className: "bg-emerald-50 text-emerald-800",
    icon: CheckCircle2,
    description:
      "Recibimos tu pago. La tienda va a contactarte para coordinar la entrega o el turno.",
  },
  failed: {
    label: "Pago rechazado",
    className: "bg-red-50 text-red-700",
    icon: XCircle,
    description:
      "El pago no se completó. Podés volver a la tienda e intentarlo de nuevo.",
  },
  cancelled: {
    label: "Pedido cancelado",
    className: "bg-neutral-100 text-neutral-700",
    icon: XCircle,
    description: "Este pedido fue cancelado.",
  },
} as const;

export default async function OrderPage({
  params,
}: {
  params: Promise<{ slug: string; orderId: string }>;
}) {
  const { slug, orderId } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) notFound();

  const order = await getOrder(orderId);
  if (!order || order.storeId !== store.id) notFound();

  const meta = STATUS_META[order.status];
  const Icon = meta.icon;
  const demoMode = isDemoMode();

  return (
    <main className="container-page max-w-3xl py-8 sm:py-12">
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-neutral-500">
              Pedido #{order.id.slice(0, 8).toUpperCase()}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold">
              {order.status === "paid" ? "¡Gracias por tu compra!" : "Estado del pedido"}
            </h1>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${meta.className}`}
          >
            <Icon className="h-4 w-4" />
            {meta.label}
          </span>
        </div>

        <p className="mt-4 text-sm text-neutral-600">{meta.description}</p>

        {order.status === "pending_payment" ? (
          <OrderActions
            orderId={order.id}
            demoMode={demoMode}
            mpConnected={Boolean(store.mpAccessToken)}
          />
        ) : null}

        <div className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {item.name} × {item.quantity}
                </p>
                {item.slotLabel ? (
                  <p className="text-xs text-neutral-500">
                    Turno: {item.slotLabel}
                  </p>
                ) : null}
              </div>
              <span>{formatARS(item.unitPriceCents * item.quantity)}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          {order.discountCents > 0 ? (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-600">Subtotal</span>
                <span>{formatARS(order.subtotalCents)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-emerald-700">
                <span>
                  Descuento
                  {order.couponCode ? ` (${order.couponCode})` : ""}
                </span>
                <span>- {formatARS(order.discountCents)}</span>
              </div>
            </>
          ) : null}
          <div className="flex items-center justify-between">
            <span className="text-sm text-neutral-600">Total</span>
            <span className="text-xl font-semibold">
              {formatARS(order.totalCents)}
            </span>
          </div>
        </div>

        {order.totalCents === 0 ? (
          <p className="mt-2 text-xs text-emerald-700">
            Pedido gratuito confirmado sin Mercado Pago.
          </p>
        ) : null}

        <div className="mt-6 grid gap-4 rounded-2xl bg-neutral-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-medium text-neutral-800">Datos del comprador</p>
            <p className="mt-1 text-neutral-600">{order.customerName}</p>
            <p className="text-neutral-600">{order.customerEmail}</p>
            <p className="text-neutral-600">{order.customerPhone}</p>
          </div>
          <div>
            <p className="font-medium text-neutral-800">Entrega</p>
            <p className="mt-1 text-neutral-600">
              {order.deliveryNotes ||
                store.deliveryNotes ||
                "La tienda coordina la entrega con vos."}
            </p>
            <p className="mt-2 text-xs text-neutral-500">
              Creado el {formatStoreDateTime(order.createdAt)} (GMT-3)
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/${store.slug}`} className="btn-primary">
            Volver a la tienda
          </Link>
          {store.whatsapp ? (
            <a
              href={`https://wa.me/${store.whatsapp.replace(/[^\d]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              Escribir a la tienda
            </a>
          ) : null}
        </div>
      </div>
    </main>
  );
}
