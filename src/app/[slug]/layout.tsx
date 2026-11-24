import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/data/db";
import { getTheme, googleFontsHref, themeStyle } from "@/lib/themes";
import { CartProvider } from "@/components/store/cart-context";
import { CartDrawer } from "@/components/store/cart-drawer";
import { StoreFooter, StoreHeader } from "@/components/store/store-header";
import { VisitTracker } from "@/components/store/visit-tracker";
import { WhatsAppButton } from "@/components/store/whatsapp-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) return { title: "Tienda no encontrada" };

  return {
    title: store.name,
    description: store.profile,
  };
}

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) notFound();

  if (store.status !== "active") {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-900 text-lg font-semibold text-white">
            D
          </div>
          <h1 className="mt-4 text-xl font-semibold">
            Esta tienda no está disponible
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            {store.status === "pending"
              ? "La tienda está pendiente de aprobación por el equipo de Ditta."
              : "La tienda se encuentra suspendida temporalmente."}
          </p>
          <Link href="/" className="btn-ghost mt-5">
            Volver a Ditta
          </Link>
        </div>
      </main>
    );
  }

  const theme = getTheme(store.themeId);
  const fontsHref = googleFontsHref(theme);

  return (
    <div style={themeStyle(theme)} className="min-h-screen bg-white font-body">
      {fontsHref ? (
        <>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link rel="stylesheet" href={fontsHref} />
        </>
      ) : null}

      <CartProvider storeId={store.id}>
        <StoreHeader store={store} hasInstagram={Boolean(store.instagramToken)} />
        {children}
        <StoreFooter store={store} />
        <CartDrawer storeSlug={store.slug} />
        <WhatsAppButton phone={store.whatsapp} storeName={store.name} />
        <VisitTracker storeId={store.id} />
      </CartProvider>
    </div>
  );
}
