import { requireStore } from "@/lib/session";
import { getAnalytics, listProducts } from "@/lib/data/db";
import { AssistantChat } from "@/components/admin/assistant-chat";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ditta" };

export default async function AdminHomePage() {
  const session = await requireStore();
  const [products, analytics] = await Promise.all([
    listProducts(session.storeId, true),
    getAnalytics(session.storeId),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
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
