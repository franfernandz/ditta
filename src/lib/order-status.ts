import type { OrderStatus } from "@/lib/types";

/** Etiquetas y estilos compartidos para el estado de un pedido. */
export const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  pending_payment: {
    label: "Pendiente",
    className: "bg-amber-50 text-amber-700",
  },
  paid: { label: "Pagado", className: "bg-emerald-50 text-emerald-700" },
  failed: { label: "Fallido", className: "bg-red-50 text-red-700" },
  cancelled: {
    label: "Cancelado",
    className: "bg-neutral-100 text-neutral-600",
  },
};
