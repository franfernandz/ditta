import { requireStore } from "@/lib/session";
import {
  getAnalytics,
  getStoreById,
  listOrders,
  listProducts,
} from "@/lib/data/db";
import { hasMpConnection } from "@/lib/mercadopago-token";
import {
  buildOnboardingSteps,
  onboardingProgress,
} from "@/lib/onboarding";
import { AssistantChat } from "@/components/admin/assistant-chat";
import { OnboardingChecklist } from "@/components/admin/onboarding-checklist";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ditta" };

export default async function AdminHomePage() {
  const session = await requireStore();
  const [store, products, orders, analytics] = await Promise.all([
    getStoreById(session.storeId),
    listProducts(session.storeId, true),
    listOrders(session.storeId),
    getAnalytics(session.storeId),
  ]);

  const steps = store
    ? buildOnboardingSteps({
        store,
        products,
        orders,
        paymentsReady:
          hasMpConnection(store) || Boolean(store.transferAlias?.trim()),
      })
    : [];
  const progress = onboardingProgress(steps);

  return (
    <div className="mx-auto max-w-3xl">
      {!progress.complete && steps.length > 0 ? (
        <OnboardingChecklist steps={steps} progress={progress} />
      ) : null}

      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Ditta</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Pedile a Ditta lo que necesites: crear productos o servicios (incluso
          gratis),
          cambiar precios, stock y disponibilidad, dar de baja ítems, crear
          cupones de descuento, reservar en feriados, aplicar un tema o ver tus
          números. Podés deshacer el último cambio.
        </p>
      </div>
      <AssistantChat
        initialAnalytics={analytics}
        productNames={products.map((product) => product.name)}
      />
    </div>
  );
}
