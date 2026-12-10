import type { Order, Product } from "@/lib/types";

/**
 * Primeros pasos de una tienda.
 *
 * Las reglas son puras para poder medir el avance tanto en el panel como en
 * las métricas de plataforma, sin duplicar criterios entre páginas.
 */

export interface OnboardingStoreInput {
  profile: string;
  photoUrl: string | null;
  address: string;
  contact: string;
}

export interface OnboardingStep {
  id: "profile" | "product" | "payments" | "first-sale";
  title: string;
  description: string;
  href: string;
  done: boolean;
}

export interface OnboardingInput {
  store: OnboardingStoreInput;
  products: Array<Pick<Product, "status">>;
  orders: Array<Pick<Order, "status">>;
  /** La tienda ya puede cobrar: Mercado Pago conectado o alias de transferencia. */
  paymentsReady: boolean;
}

export interface OnboardingProgress {
  done: number;
  total: number;
  percent: number;
  complete: boolean;
}

/** Una tienda se considera presentada si tiene perfil, foto, dirección y contacto. */
export function isStoreProfileComplete(store: OnboardingStoreInput): boolean {
  return Boolean(
    store.profile.trim() &&
      store.photoUrl &&
      store.address.trim() &&
      store.contact.trim(),
  );
}

export function buildOnboardingSteps(input: OnboardingInput): OnboardingStep[] {
  const hasPublishedProduct = input.products.some(
    (product) => product.status === "active",
  );
  const hasPaidOrder = input.orders.some((order) => order.status === "paid");

  return [
    {
      id: "profile",
      title: "Completá el perfil de tu tienda",
      description: "Sumá una foto, tu historia y los datos de contacto.",
      href: "/admin/settings",
      done: isStoreProfileComplete(input.store),
    },
    {
      id: "product",
      title: "Publicá tu primer producto o servicio",
      description: "Cargá precio, stock y una imagen para empezar a vender.",
      href: "/admin/products",
      done: hasPublishedProduct,
    },
    {
      id: "payments",
      title: "Configurá cómo cobrar",
      description:
        "Conectá Mercado Pago o cargá un alias para transferencias.",
      href: "/admin/settings",
      done: input.paymentsReady,
    },
    {
      id: "first-sale",
      title: "Compartí tu tienda y conseguí tu primera venta",
      description:
        "Pasá el link de tu tienda por WhatsApp y redes para recibir pedidos.",
      href: "/admin/orders",
      done: hasPaidOrder,
    },
  ];
}

export function onboardingProgress(
  steps: OnboardingStep[],
): OnboardingProgress {
  const done = steps.filter((step) => step.done).length;
  const total = steps.length;
  return {
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    complete: total > 0 && done === total,
  };
}
