import Link from "next/link";
import { Mail, MapPin, Phone, Settings } from "lucide-react";
import type { Store } from "@/lib/types";
import { initials } from "@/lib/utils";
import { CartButton } from "@/components/store/cart-button";

export function StoreHeader({
  store,
  isAdmin = false,
}: {
  store: Store;
  isAdmin?: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link
          href={`/${store.slug}`}
          className="flex min-w-0 items-center gap-2.5"
        >
          {store.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={store.photoUrl}
              alt={store.name}
              className="h-9 w-9 rounded-xl object-cover"
            />
          ) : (
            <span className="theme-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold">
              {initials(store.name) || "D"}
            </span>
          )}
          <span className="truncate font-heading text-base font-semibold">
            {store.name}
          </span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm text-neutral-600 md:flex">
          <Link
            href={`/${store.slug}#catalogo`}
            className="hover:text-neutral-900"
          >
            Catálogo
          </Link>
          <Link
            href={`/${store.slug}#contacto`}
            className="hover:text-neutral-900"
          >
            Contacto
          </Link>
        </nav>

        <div className="flex items-center gap-1.5">
          {isAdmin ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
              aria-label="Panel de administración"
              title="Panel de administración"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Panel</span>
            </Link>
          ) : null}
          <CartButton />
        </div>
      </div>
    </header>
  );
}

export function StoreFooter({ store }: { store: Store }) {
  return (
    <footer id="contacto" className="border-t border-neutral-200 bg-white">
      <div className="container-page grid gap-6 py-10 sm:grid-cols-2">
        <div>
          <h2 className="font-heading text-lg font-semibold">{store.name}</h2>
          <p className="mt-2 max-w-md text-sm text-neutral-600">
            {store.profile}
          </p>
          {store.deliveryNotes ? (
            <p className="mt-3 rounded-xl bg-neutral-50 px-3 py-2 text-sm text-neutral-600">
              <span className="font-medium text-neutral-800">Entrega: </span>
              {store.deliveryNotes}
            </p>
          ) : null}
        </div>
        <div className="space-y-2 text-sm text-neutral-600">
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            {store.address}
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4" />
            {store.contact}
          </p>
          {store.email ? (
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              <a className="underline" href={`mailto:${store.email}`}>
                {store.email}
              </a>
            </p>
          ) : null}
          <p className="pt-3 text-xs text-neutral-400">
            Tienda creada con{" "}
            <Link href="/" className="underline">
              Ditta
            </Link>
            . Precios en pesos argentinos.
          </p>
        </div>
      </div>
    </footer>
  );
}
