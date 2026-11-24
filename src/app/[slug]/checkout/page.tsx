import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/data/db";
import { checkoutEnabled, isDemoMode } from "@/lib/demo";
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
        Completá tus datos para pagar en la cuenta de Mercado Pago de{" "}
        {store.name}.
      </p>
      <div className="mt-6">
        <CheckoutForm
          storeSlug={store.slug}
          storeName={store.name}
          deliveryNotes={store.deliveryNotes}
          checkoutAvailable={checkoutEnabled(Boolean(store.mpAccessToken))}
          demoMode={isDemoMode()}
        />
      </div>
    </main>
  );
}
