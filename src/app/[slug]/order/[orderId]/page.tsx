import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Download, Truck, XCircle } from "lucide-react";
import { getOrder, getStoreBySlug } from "@/lib/data/db";
import { formatARS } from "@/lib/currency";
import { formatStoreDateTime } from "@/lib/dates";
import { isDemoMode } from "@/lib/demo";
import { hasMpConnection } from "@/lib/mercadopago-token";
import { SHIPPING_DELIVERY_LABELS } from "@/lib/shipping";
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
  const isTransfer = order.paymentMethod === "transfer";
  const transferAlias = order.transferAlias ?? store.transferAlias;
  const description =
    order.status === "pending_payment" && isTransfer
      ? "Para completar el pedido, transferí el total al alias de la tienda. Cuando reciba el pago, va a confirmar la compra."
      : meta.description;

  const digitalItems = order.items.filter((item) => item.digitalFilePath);
  const allDigital =
    order.items.length > 0 && digitalItems.length === order.items.length;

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

        <p className="mt-4 text-sm text-neutral-600">{description}</p>

        {order.status === "pending_payment" && !isTransfer ? (
          <OrderActions
            orderId={order.id}
            demoMode={demoMode}
            mpConnected={hasMpConnection(store)}
          />
        ) : null}

        {isTransfer ? (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-900">
              Pago por transferencia bancaria
            </p>
            {order.status === "pending_payment" ? (
              <>
                <p className="mt-2 text-sm text-emerald-800">
                  Transferí <strong>{formatARS(order.totalCents)}</strong> al
                  alias:
                </p>
                <p className="mt-1 break-all font-mono text-lg font-semibold text-emerald-950">
                  {transferAlias}
                </p>
                <p className="mt-2 text-xs text-emerald-700">
                  Cuando la tienda reciba la transferencia, va a confirmar el
                  pedido. Guardá el comprobante por si te lo solicita.
                </p>
                {store.whatsapp ? (
                  <a
                    href={`https://wa.me/${store.whatsapp.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
                      `Hola, hice una transferencia por el pedido #${order.id.slice(0, 8).toUpperCase()}.`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex text-sm font-semibold text-emerald-900 underline"
                  >
                    Enviar comprobante por WhatsApp
                  </a>
                ) : null}
              </>
            ) : (
              <p className="mt-2 text-sm text-emerald-800">
                {order.status === "paid"
                  ? "La tienda confirmó la transferencia."
                  : "Este pago por transferencia no se completó."}
              </p>
            )}
          </div>
        ) : null}

        {digitalItems.length > 0 ? (
          <div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-violet-900">
              <Download className="h-4 w-4" />
              Descargas digitales
            </p>
            {order.status === "paid" ? (
              <>
                <p className="mt-1 text-sm text-violet-800">
                  Ya podés descargar los archivos de tu compra.
                </p>
                <ul className="mt-3 space-y-2">
                  {digitalItems.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`/api/orders/${order.id}/download/${item.id}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-violet-900 shadow-sm hover:bg-violet-100"
                      >
                        <Download className="h-4 w-4" />
                        {item.digitalFileName ?? item.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-1 text-sm text-violet-800">
                {order.status === "pending_payment"
                  ? "Los enlaces de descarga se habilitan cuando se confirma el pago."
                  : "Este pedido no tiene descargas disponibles."}
              </p>
            )}
          </div>
        ) : null}

        <div className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  {item.digitalFilePath ? (
                    <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
                      Digital
                    </span>
                  ) : null}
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
          {order.discountCents > 0 || order.transferDiscountCents > 0 ? (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-600">Subtotal</span>
                <span>{formatARS(order.subtotalCents)}</span>
              </div>
              {order.discountCents > 0 ? (
                <div className="flex items-center justify-between text-sm text-emerald-700">
                  <span>
                    Descuento
                    {order.couponCode ? ` (${order.couponCode})` : ""}
                  </span>
                  <span>- {formatARS(order.discountCents)}</span>
                </div>
              ) : null}
              {order.transferDiscountCents > 0 ? (
                <div className="flex items-center justify-between text-sm text-emerald-700">
                  <span>
                    Descuento por transferencia
                    {order.transferDiscountPercent > 0
                      ? ` (${order.transferDiscountPercent}%)`
                      : ""}
                  </span>
                  <span>- {formatARS(order.transferDiscountCents)}</span>
                </div>
              ) : null}
            </>
          ) : null}
          {order.shipping ? (
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-600">
                Envío ({order.shipping.productName})
              </span>
              <span>{formatARS(order.shipping.costCents)}</span>
            </div>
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
            Pedido gratuito confirmado.
          </p>
        ) : null}

        <div className="mt-6 grid gap-4 rounded-2xl bg-neutral-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-medium text-neutral-800">Datos del comprador</p>
            <p className="mt-1 text-neutral-600">{order.customerName}</p>
            <p className="text-neutral-600">{order.customerEmail}</p>
            <p className="text-neutral-600">{order.customerPhone}</p>
            <p className="mt-2 text-xs text-neutral-500">
              Medio de pago:{" "}
              {isTransfer ? "Transferencia bancaria" : "Mercado Pago"}
            </p>
          </div>
          <div>
            <p className="font-medium text-neutral-800">Entrega</p>
            {order.shipping ? (
              <>
                <p className="mt-1 flex items-center gap-1.5 font-medium text-neutral-700">
                  <Truck className="h-4 w-4" />
                  {SHIPPING_DELIVERY_LABELS[order.shipping.deliveredType]}
                </p>
                {order.shipping.deliveredType === "S" &&
                order.shipping.agencyName ? (
                  <p className="mt-1 text-neutral-600">
                    Sucursal: {order.shipping.agencyName}
                  </p>
                ) : (
                  <p className="mt-1 text-neutral-600">
                    {[
                      order.shipping.address.streetName,
                      order.shipping.address.streetNumber,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    {order.shipping.address.floor
                      ? `, piso ${order.shipping.address.floor}`
                      : ""}
                    {order.shipping.address.apartment
                      ? `, depto ${order.shipping.address.apartment}`
                      : ""}
                  </p>
                )}
                <p className="text-neutral-600">
                  {order.shipping.address.city
                    ? `${order.shipping.address.city}, `
                    : ""}
                  {order.shipping.address.province}{" "}
                  {order.shipping.address.postalCode}
                </p>
                <p className="mt-2 text-xs text-neutral-500">
                  {order.shipping.importedAt
                    ? "Envío importado en MiCorreo."
                    : order.status === "paid"
                      ? "Estamos importando el envío en MiCorreo."
                      : "El envío se importa a MiCorreo cuando se confirma el pago."}
                </p>
                {order.shipping.reference ? (
                  <p className="text-xs text-neutral-500">
                    Orden de envío: {order.shipping.reference}
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <p className="mt-1 text-neutral-600">
                  {allDigital
                    ? "Producto digital: la descarga se hace desde esta misma página."
                    : order.deliveryNotes ||
                      store.deliveryNotes ||
                      "La tienda coordina la entrega con vos."}
                </p>
                <p className="mt-2 text-xs text-neutral-500">
                  Creado el {formatStoreDateTime(order.createdAt)} (GMT-3)
                </p>
              </>
            )}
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
