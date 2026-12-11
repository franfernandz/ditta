import Link from "next/link";
import { CalendarClock, FileDown, Package } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatARS } from "@/lib/currency";
import { QuickAddButton } from "@/components/store/quick-add-button";

function ProductImage({ product }: { product: Product }) {
  if (product.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={product.imageUrl}
        alt={product.name}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-neutral-100 via-white to-neutral-200">
      {product.type === "service" ? (
        <CalendarClock className="h-8 w-8 text-neutral-400" />
      ) : product.type === "digital" ? (
        <FileDown className="h-8 w-8 text-neutral-400" />
      ) : (
        <Package className="h-8 w-8 text-neutral-400" />
      )}
    </div>
  );
}

export function ProductCard({
  product,
  storeSlug,
}: {
  product: Product;
  storeSlug: string;
}) {
  const needsSlot = product.type === "service" && product.calendarEnabled;
  const soldOut = product.type !== "digital" && product.stock <= 0;
  const isDigital = product.type === "digital";

  return (
    <article className="card flex flex-col overflow-hidden">
      <Link
        href={`/${storeSlug}/p/${product.id}`}
        className="block aspect-[4/3] overflow-hidden bg-neutral-100"
      >
        <ProductImage product={product} />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-heading text-base font-semibold leading-snug">
            <Link href={`/${storeSlug}/p/${product.id}`}>{product.name}</Link>
          </h3>
          {product.type === "service" ? (
            <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
              Servicio
            </span>
          ) : isDigital ? (
            <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
              Digital
            </span>
          ) : null}
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-neutral-600">
          {product.description}
        </p>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-base font-semibold">
            {formatARS(product.priceCents)}
          </span>
          <span
            className={
              soldOut
                ? "text-xs font-medium text-red-600"
                : "text-xs text-neutral-500"
            }
          >
            {isDigital
              ? "Descarga inmediata"
              : soldOut
                ? "Sin stock"
                : `${product.stock} disponibles`}
          </span>
        </div>
        <div className="mt-4">
          {needsSlot ? (
            <Link
              href={`/${storeSlug}/p/${product.id}`}
              className="btn-ghost w-full"
            >
              <CalendarClock className="h-4 w-4" />
              {soldOut ? "Ver detalle" : "Elegir horario"}
            </Link>
          ) : (
            <QuickAddButton product={product} />
          )}
        </div>
      </div>
    </article>
  );
}
