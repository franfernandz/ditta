import { describe, expect, it } from "vitest";
import {
  buildOnboardingSteps,
  isStoreProfileComplete,
  onboardingProgress,
  type OnboardingInput,
} from "@/lib/onboarding";

const completeStore = {
  profile: "Cerámica artesanal",
  photoUrl: "https://example.com/foto.jpg",
  address: "Calle 123",
  contact: "1155550000",
};

function input(overrides: Partial<OnboardingInput> = {}): OnboardingInput {
  return {
    store: completeStore,
    products: [],
    orders: [],
    paymentsReady: false,
    ...overrides,
  };
}

describe("isStoreProfileComplete", () => {
  it("exige perfil, foto, dirección y contacto", () => {
    expect(isStoreProfileComplete(completeStore)).toBe(true);
    expect(isStoreProfileComplete({ ...completeStore, photoUrl: null })).toBe(
      false,
    );
    expect(isStoreProfileComplete({ ...completeStore, profile: "  " })).toBe(
      false,
    );
    expect(isStoreProfileComplete({ ...completeStore, address: "" })).toBe(
      false,
    );
    expect(isStoreProfileComplete({ ...completeStore, contact: " " })).toBe(
      false,
    );
  });
});

describe("buildOnboardingSteps", () => {
  it("nace sin pasos completados", () => {
    const steps = buildOnboardingSteps(
      input({ store: { ...completeStore, profile: "" } }),
    );
    expect(steps).toHaveLength(4);
    expect(steps.every((step) => !step.done)).toBe(true);
    expect(onboardingProgress(steps)).toEqual({
      done: 0,
      total: 4,
      percent: 0,
      complete: false,
    });
  });

  it("marca perfil, pago y venta cuando corresponde", () => {
    const steps = buildOnboardingSteps(
      input({
        products: [{ status: "active" }],
        orders: [{ status: "paid" }],
        paymentsReady: true,
      }),
    );
    expect(onboardingProgress(steps)).toEqual({
      done: 4,
      total: 4,
      percent: 100,
      complete: true,
    });
  });

  it("no cuenta productos archivados ni pedidos pendientes", () => {
    const steps = buildOnboardingSteps(
      input({
        store: { ...completeStore, photoUrl: null },
        products: [{ status: "archived" }, { status: "draft" }],
        orders: [{ status: "pending_payment" }],
        paymentsReady: false,
      }),
    );
    expect(steps.find((step) => step.id === "product")?.done).toBe(false);
    expect(steps.find((step) => step.id === "first-sale")?.done).toBe(false);
    expect(onboardingProgress(steps).percent).toBe(0);
  });

  it("calcula el porcentaje redondeado", () => {
    const steps = buildOnboardingSteps(
      input({
        store: { ...completeStore, photoUrl: null },
        products: [{ status: "active" }],
      }),
    );
    expect(onboardingProgress(steps).percent).toBe(25);
  });
});
