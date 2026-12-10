import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/data/db";
import { hasMpConnection } from "@/lib/mercadopago-token";
import { isDemoMode } from "@/lib/demo";
import { isMiCorreoConfigured } from "@/lib/shipping";
import { CheckoutForm } from "@/components/store/checkout-form";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) notFound();

  return (
    <main className="container-page py-8 sm:py-12">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-neutral-600">
        Completá tus datos para confirmar tu compra en {store.name}.
      </p>
      <div className="mt-6">
        <CheckoutForm
          storeSlug={store.slug}
          storeName={store.name}
          deliveryNotes={store.deliveryNotes}
          mpConnected={hasMpConnection(store)}
          transferAlias={store.transferAlias}
          transferDiscountPercent={store.transferDiscountPercent}
          demoMode={isDemoMode()}
          miCorreoEnabled={isMiCorreoConfigured(store)}
          defaultProvince={store.province}
        />
      </div>
    </main>
  );
}
