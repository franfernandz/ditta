import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { StoreDirectory } from "@/components/landing/store-directory";
import {
  parseStoreDirectoryFilters,
  type StoreDirectorySearchParams,
} from "@/lib/store-directory";
import { loadStoreDirectory } from "@/lib/store-directory-server";
import { APP_VERSION_LABEL } from "@/lib/version";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tiendas",
  description:
    "Explorá todas las Dittas activas: buscá por nombre, categoría, producto, barrio o provincia y mirá los locales en el mapa.",
};

export default async function StoresPage({
  searchParams,
}: {
  searchParams: Promise<StoreDirectorySearchParams>;
}) {
  const [directory, params] = await Promise.all([
    loadStoreDirectory(),
    searchParams,
  ]);
  const filters = parseStoreDirectoryFilters(params);

  return (
    <main className="landing relative min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-[var(--brand-border)] bg-white/85 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-onprimary">
              D
            </span>
            <span className="text-lg font-semibold tracking-tight">Ditta</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm sm:gap-2">
            <Link
              href="#buscar"
              className="hidden rounded-lg px-3 py-2 text-[var(--brand-ink-soft)] hover:text-[var(--brand-strong)] md:block"
            >
              Buscar tiendas
            </Link>
            <Link
              href="/#tutorial"
              className="hidden rounded-lg px-3 py-2 text-[var(--brand-ink-soft)] hover:text-[var(--brand-strong)] md:block"
            >
              Cómo funciona
            </Link>
            <Link
              href="/#precios"
              className="hidden rounded-lg px-3 py-2 text-[var(--brand-ink-soft)] hover:text-[var(--brand-strong)] sm:block"
            >
              Precios
            </Link>
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-[var(--brand-ink-soft)] hover:text-[var(--brand-strong)]"
            >
              Ingresar
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-primary px-4 py-2 font-semibold text-onprimary transition hover:bg-[var(--brand-primary-hover)]"
            >
              Crear mi tienda
            </Link>
          </nav>
        </div>
      </header>

      <section className="border-b border-[var(--brand-border)] bg-white/70">
        <div className="container-page flex flex-wrap items-end justify-between gap-6 py-12">
          <div className="max-w-2xl">
            <Link
              href="/"
              className="landing-link inline-flex items-center gap-1.5 text-sm font-medium"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al inicio
            </Link>
            <span className="landing-kicker mt-6 block text-xs font-semibold uppercase tracking-[0.2em]">
              Directorio
            </span>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--brand-ink)] sm:text-4xl">
              Todas las Dittas
            </h1>
            <p className="mt-2 text-[var(--brand-ink-soft)]">
              Explorá las tiendas activas de la plataforma y filtrá por nombre,
              categoría, producto, barrio o provincia.
            </p>
          </div>
          <Link href="/register" className="btn-brand">
            Crear mi tienda
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <StoreDirectory
        items={directory}
        initialFilters={filters}
        kicker="Buscador"
        title="Encontrá tiendas cerca tuyo"
        description="Cada criterio funciona por separado. Si elegís una zona, también te mostramos los locales en el mapa."
      />

      <footer className="border-t border-[var(--brand-border)] bg-white/80">
        <div className="container-page flex flex-col gap-3 py-8 text-sm text-[var(--brand-ink-soft)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Ditta · {APP_VERSION_LABEL}. Precios en
            pesos argentinos.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/" className="hover:text-[var(--brand-strong)]">
              Inicio
            </Link>
            <Link href="#buscar" className="hover:text-[var(--brand-strong)]">
              Buscar tiendas
            </Link>
            <Link href="/register" className="hover:text-[var(--brand-strong)]">
              Crear mi tienda
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
