import type { Product, Store } from "@/lib/types";

export type StoreInput = Omit<
  Store,
  "id" | "createdAt" | "updatedAt" | "status" | "themeId"
> & {
  status?: Store["status"];
  themeId?: string;
};

export type ProductInput = Omit<Product, "id" | "createdAt" | "updatedAt">;

export interface CustomerInput {
  name: string;
  email: string;
  phone: string;
  deliveryNotes?: string;
}

export interface CheckoutItemInput {
  productId: string;
  quantity: number;
  slotStart?: string;
  slotEnd?: string;
  slotLabel?: string;
}
