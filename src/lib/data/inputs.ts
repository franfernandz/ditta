import type {
  Coupon,
  CouponDiscountType,
  CouponScope,
  Product,
  Store,
  WeeklyAvailability,
} from "@/lib/types";

export type StoreInput = Omit<
  Store,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "status"
  | "themeId"
  | "reserveOnHolidays"
  | "transferAlias"
  | "transferDiscountPercent"
  | "plan"
  | "latitude"
  | "longitude"
> & {
  status?: Store["status"];
  themeId?: string;
  reserveOnHolidays?: boolean;
  transferAlias?: string | null;
  transferDiscountPercent?: number;
  plan?: Store["plan"];
  latitude?: number | null;
  longitude?: number | null;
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

export interface CouponInput {
  storeId: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  scope: CouponScope;
  productIds?: string[];
  expiresAt?: string | null;
  maxUses?: number | null;
  active?: boolean;
}

export type CouponPatch = Partial<
  Pick<Coupon, "active" | "code" | "expiresAt" | "maxUses">
>;
