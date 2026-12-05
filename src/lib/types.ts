export type StoreStatus = "pending" | "active" | "suspended";
export type StorePlan = "trial" | "pro";
export type ProductType = "product" | "service";
export type ProductStatus = "draft" | "active" | "archived";
export type OrderStatus = "pending_payment" | "paid" | "failed" | "cancelled";
export type PaymentMethod = "mercadopago" | "transfer";
export type ReservationStatus = "selected" | "confirmed" | "cancelled" | "expired";
export type CouponDiscountType = "percent" | "fixed";
export type CouponScope = "store" | "items";
export type CouponStatus = "active" | "inactive" | "expired" | "exhausted";

export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const TIME_BLOCKS = ["morning", "afternoon", "evening"] as const;
export type TimeBlock = (typeof TIME_BLOCKS)[number];
export type WeeklyAvailability = Partial<Record<Weekday, TimeBlock[]>>;

export interface Store {
  id: string;
  slug: string;
  name: string;
  profile: string;
  photoUrl: string | null;
  address: string;
  category: string;
  neighborhood: string;
  province: string;
  latitude: number | null;
  longitude: number | null;
  contact: string;
  whatsapp: string;
  email: string | null;
  themeId: string;
  instagramToken: string | null;
  mpAccessToken: string | null;
  transferAlias: string | null;
  /** Descuento entero (0-100) aplicado al pagar con transferencia. */
  transferDiscountPercent: number;
  status: StoreStatus;
  plan: StorePlan;
  reserveOnHolidays: boolean;
  ownerEmail: string | null;
  deliveryNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string | null;
  type: ProductType;
  calendarEnabled: boolean;
  durationMinutes: number;
  capacityPerSlot: number;
  availability: WeeklyAvailability;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Reservation {
  id: string;
  storeId: string;
  productId: string;
  slotStart: string;
  slotEnd: string;
  capacity: number;
  status: ReservationStatus;
  orderId: string | null;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  reservationId: string | null;
  slotLabel: string | null;
}

export interface Order {
  id: string;
  storeId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  subtotalCents: number;
  /** Descuento del cupón. */
  discountCents: number;
  /** Descuento adicional por pagar con transferencia. */
  transferDiscountCents: number;
  transferDiscountPercent: number;
  transferAlias: string | null;
  totalCents: number;
  couponId: string | null;
  couponCode: string | null;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  mpPreferenceId: string | null;
  mpPaymentId: string | null;
  deliveryNotes: string | null;
  createdAt: string;
  paidAt: string | null;
  items: OrderItem[];
}

export interface Coupon {
  id: string;
  storeId: string;
  code: string;
  discountType: CouponDiscountType;
  /** Porcentaje (1-100) o monto fijo en centavos, según discountType. */
  discountValue: number;
  scope: CouponScope;
  productIds: string[];
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Visit {
  id: string;
  storeId: string;
  sessionId: string;
  path: string;
  createdAt: string;
}

export type UserRole = "platform" | "store";

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  storeId: string | null;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  priceCents: number;
  quantity: number;
  type: ProductType;
  calendarEnabled: boolean;
  reservationId: string | null;
  slotLabel: string | null;
  slotStart?: string | null;
  slotEnd?: string | null;
}

export interface Analytics {
  visits: number;
  orders: number;
  revenueCents: number;
  recentOrders: Order[];
}

export interface Database {
  stores: Store[];
  products: Product[];
  orders: Order[];
  coupons: Coupon[];
  reservations: Reservation[];
  visits: Visit[];
  users: User[];
}
