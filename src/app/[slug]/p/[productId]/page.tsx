import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, FileDown, Package } from "lucide-react";
import { getProduct, getStoreBySlug } from "@/lib/data/db";
import { formatARS } from "@/lib/currency";
import { AddToCartPanel } from "@/components/store/add-to-cart-panel";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string; productId: string }>;
}) {
  const { slug, productId } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) notFound();

  const product = await getProduct(productId);
  if (!product || product.storeId !== store.id || product.status !== "active") {
    notFound();
  }

  const isDigital = product.type === "digital";
  const soldOut = !isDigital && product.stock <= 0;

  return (
    <main className="container-page py-8 sm:py-12">
      <Link
        href={`/${store.slug}`}
        className="inline-flex items-center gap-1.5 text-sm text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver al catálogo
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-100">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.imageUrl}
              alt={product.name}
              className="aspect-square h-full w-full object-cover"
            />
          ) : (
            <div className="flex aspect-square items-center justify-center bg-gradient-to-br from-neutral-100 via-white to-neutral-200">
              {product.type === "service" ? (
                <CalendarClock className="h-16 w-16 text-neutral-300" />
              ) : isDigital ? (
                <FileDown className="h-16 w-16 text-neutral-300" />
              ) : (
                <Package className="h-16 w-16 text-neutral-300" />
              )}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                isDigital
                  ? "rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700"
                  : "rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600"
              }
            >
              {product.type === "service"
                ? "Servicio"
                : isDigital
                  ? "Producto digital"
                  : "Producto"}
            </span>
            {product.type === "service" && product.calendarEnabled ? (
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600">
                Requiere turno
              </span>
            ) : null}
            {soldOut ? (
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                Sin stock
              </span>
            ) : null}
          </div>

          <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
            {product.name}
          </h1>
          <p className="mt-3 text-neutral-700">{product.description}</p>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl font-semibold">
              {formatARS(product.priceCents)}
            </span>
            <span className="text-sm text-neutral-500">
              {isDigital
                ? "Descarga al confirmar el pago"
                : soldOut
                  ? "Sin stock disponible"
                  : `${product.stock} disponibles`}
            </span>
          </div>

          <div className="mt-6">
            <AddToCartPanel product={product} />
          </div>

          <div className="mt-6 rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
            <p className="font-medium text-neutral-800">
              {isDigital ? "Descarga" : "Entrega"}
            </p>
            <p className="mt-1">
              {isDigital
                ? "Cuando se confirme el pago, el enlace de descarga aparece en el detalle de tu pedido."
                : (store.deliveryNotes ??
                  "La tienda coordina la entrega o el retiro directamente con vos.")}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
