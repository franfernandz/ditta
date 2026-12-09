import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  ExternalLink,
  Palette,
  Settings,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import { getStoreById } from "@/lib/data/db";
import { requireStore } from "@/lib/session";
import { APP_VERSION_LABEL } from "@/lib/version";
import { LogoutButton } from "@/components/admin/logout-button";
import { BrandMark } from "@/components/brand-mark";

const NAV = [
  { href: "/admin", label: "Ditta", icon: Sparkles },
  { href: "/admin/orders", label: "Pedidos", icon: ClipboardList },
  { href: "/admin/products", label: "Catálogo", icon: ShoppingBag },
  { href: "/admin/coupons", label: "Cupones", icon: Tag },
  { href: "/admin/theme", label: "Tema", icon: Palette },
  { href: "/admin/analytics", label: "Analítica", icon: BarChart3 },
  { href: "/admin/settings", label: "Ajustes", icon: Settings },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStore();
  const store = await getStoreById(session.storeId);

  if (!store) redirect("/login");

  return (
    <div className="min-h-screen bg-neutral-100">
      <div className="mx-auto flex max-w-7xl">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-neutral-200 bg-white lg:flex">
          <div className="border-b border-neutral-200 p-5">
            <Link href="/" className="flex items-center gap-2">
              <BrandMark />
              <span className="font-heading text-lg font-bold">Ditta</span>
            </Link>
            <div className="mt-4 rounded-xl bg-neutral-50 p-3">
              <p className="truncate text-sm font-medium">{store.name}</p>
              <p className="truncate text-xs text-neutral-500">Ditta/{store.slug}</p>
              <span
                className={
                  store.status === "active"
                    ? "mt-2 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                    : "mt-2 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700"
                }
              >
                {store.status === "active"
                  ? "Publicada"
                  : store.status === "pending"
                    ? "Pendiente"
                    : "Suspendida"}
              </span>
            </div>
          </div>

          <nav className="flex-1 space-y-1 p-3">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
            <Link
              href={`/${store.slug}`}
              target="_blank"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              <ExternalLink className="h-4 w-4" />
              Ver mi tienda
            </Link>
          </nav>

          <div className="border-t border-neutral-200 p-3">
            <p className="truncate px-3 pb-2 text-xs text-neutral-500">
              {session.email}
            </p>
            <LogoutButton />
            <p className="px-3 pt-2 text-[11px] text-neutral-400">
              Ditta {APP_VERSION_LABEL}
            </p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur lg:hidden">
            <div className="flex h-14 items-center justify-between px-4">
              <Link href="/admin" className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-xs font-bold text-white">
                  D
                </span>
                <span className="truncate text-sm font-semibold">{store.name}</span>
              </Link>
              <LogoutButton compact />
            </div>
            <nav className="flex gap-1 overflow-x-auto px-2 pb-2">
              {NAV.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
                >
                  {label}
                </Link>
              ))}
              <Link
                href={`/${store.slug}`}
                target="_blank"
                className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
              >
                Ver tienda
              </Link>
            </nav>
          </header>

          {store.status !== "active" ? (
            <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 lg:px-8">
              Tu tienda está suspendida. Podés revisar el contenido, pero no es
              visible para tus clientes. Escribinos si necesitás reactivarla.
            </div>
          ) : null}

          <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
