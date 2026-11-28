import type { Product, Store, WeeklyAvailability } from "@/lib/types";

export type StoreInput = Omit<
  Store,
  "id" | "createdAt" | "updatedAt" | "status" | "themeId" | "reserveOnHolidays"
> & {
  status?: Store["status"];
  themeId?: string;
  reserveOnHolidays?: boolean;
};

export type ProductInput = Omit<
  Product,
  "id" | "createdAt" | "updatedAt" | "availability"
> & {
  availability?: WeeklyAvailability;
};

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
