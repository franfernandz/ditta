import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, LayoutDashboard, Plus } from "lucide-react";
import { getSession } from "@/lib/session";
import { APP_VERSION_LABEL } from "@/lib/version";
import { LogoutButton } from "@/components/admin/logout-button";

export default async function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session || session.role !== "platform") redirect("/login?next=/tienda-admin");

  return (
    <div className="min-h-screen bg-neutral-100">
      <header className="border-b border-neutral-200 bg-white">
        <div className="container-page flex h-16 items-center justify-between">
          <Link href="/tienda-admin" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-900 text-sm font-bold text-white">
              D
            </span>
            <span className="text-lg font-semibold">Ditta</span>
            <span className="ml-1 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
              Plataforma
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link
              href="/tienda-admin"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-neutral-600 hover:bg-neutral-100"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Tiendas</span>
            </Link>
            <Link
              href="/tienda-admin/new"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-neutral-600 hover:bg-neutral-100"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nueva tienda</span>
            </Link>
            <Link
              href="/demo"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-neutral-600 hover:bg-neutral-100"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Demo</span>
            </Link>
            <span className="hidden px-2 text-[11px] text-neutral-400 sm:inline">
              {APP_VERSION_LABEL}
            </span>
            <LogoutButton compact />
          </nav>
        </div>
      </header>
      <main className="container-page py-6 sm:py-8">{children}</main>
    </div>
  );
}
