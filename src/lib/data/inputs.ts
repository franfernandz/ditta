import type {
  Coupon,
  CouponDiscountType,
  CouponScope,
  Product,
  ShippingAddress,
  ShippingDeliveryType,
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
  | "miCorreoEnabled"
  | "miCorreoEnvironment"
  | "miCorreoCustomerId"
  | "miCorreoUser"
  | "miCorreoPassword"
  | "miCorreoOriginPostalCode"
  | "packageWeightGrams"
  | "packageHeightCm"
  | "packageWidthCm"
  | "packageLengthCm"
> & {
  status?: Store["status"];
  themeId?: string;
  reserveOnHolidays?: boolean;
  transferAlias?: string | null;
  transferDiscountPercent?: number;
  plan?: Store["plan"];
  latitude?: number | null;
  longitude?: number | null;
  miCorreoEnabled?: boolean;
  miCorreoEnvironment?: Store["miCorreoEnvironment"];
  miCorreoCustomerId?: string | null;
  miCorreoUser?: string | null;
  miCorreoPassword?: string | null;
  miCorreoOriginPostalCode?: string | null;
  packageWeightGrams?: number;
  packageHeightCm?: number;
  packageWidthCm?: number;
  packageLengthCm?: number;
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

/** Envío ya cotizado y validado en el servidor. */
export interface ShippingSelection {
  deliveredType: ShippingDeliveryType;
  productType: string;
  productName: string;
  costCents: number;
  address: ShippingAddress;
  agencyCode?: string | null;
  agencyName?: string | null;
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
