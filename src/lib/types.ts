export type StoreStatus = "pending" | "active" | "suspended";
export type StorePlan = "trial" | "pro";
export type ProductType = "product" | "service" | "digital";
export type ProductStatus = "draft" | "active" | "archived";
export type OrderStatus = "pending_payment" | "paid" | "failed" | "cancelled";
export type PaymentMethod = "mercadopago" | "transfer";
export type ReservationStatus = "selected" | "confirmed" | "cancelled" | "expired";
export type CouponDiscountType = "percent" | "fixed";
export type CouponScope = "store" | "items";
export type CouponStatus = "active" | "inactive" | "expired" | "exhausted";
export type MiCorreoEnvironment = "test" | "production";
export type ShippingDeliveryType = "D" | "S";
export type MpConnectionStatus = "connected" | "expired" | "revoked";
export type StoreSubscriptionInterval = "monthly" | "annual";
export type StoreSubscriptionStatus =
  | "pending"
  | "authorized"
  | "paused"
  | "cancelled"
  | "rejected";

export interface ShippingAddress {
  streetName: string;
  streetNumber: string;
  floor: string | null;
  apartment: string | null;
  city: string;
  province: string;
  provinceCode: string;
  postalCode: string;
}

export interface OrderShipping {
  deliveredType: ShippingDeliveryType;
  productType: string;
  productName: string;
  costCents: number;
  address: ShippingAddress;
  agencyCode: string | null;
  agencyName: string | null;
  reference: string | null;
  trackingNumber: string | null;
  importedAt: string | null;
}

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
  /** Access token de Mercado Pago, cifrado si se conectó con OAuth. */
  mpAccessToken: string | null;
  /** Refresh token de OAuth, cifrado. Null en conexiones manuales. */
  mpRefreshToken: string | null;
  /** ID de la cuenta de Mercado Pago autorizada. */
  mpUserId: string | null;
  mpTokenExpiresAt: string | null;
  mpScope: string | null;
  mpConnectedAt: string | null;
  mpConnectionStatus: MpConnectionStatus | null;
  transferAlias: string | null;
  /** Descuento entero (0-100) aplicado al pagar con transferencia. */
  transferDiscountPercent: number;
  status: StoreStatus;
  plan: StorePlan;
  reserveOnHolidays: boolean;
  ownerEmail: string | null;
  deliveryNotes: string | null;
  /** Integración con Correo Argentino (API MiCorreo). */
  miCorreoEnabled: boolean;
  miCorreoEnvironment: MiCorreoEnvironment;
  miCorreoCustomerId: string | null;
  miCorreoUser: string | null;
  miCorreoPassword: string | null;
  miCorreoOriginPostalCode: string | null;
  /** Paquete por defecto para cotizar y despachar envíos. */
  packageWeightGrams: number;
  packageHeightCm: number;
  packageWidthCm: number;
  packageLengthCm: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSubscription {
  id: string;
  storeId: string;
  planInterval: StoreSubscriptionInterval;
  amountArs: number;
  status: StoreSubscriptionStatus;
  mpPreapprovalId: string | null;
  payerEmail: string | null;
  startedAt: string | null;
  nextPaymentDate: string | null;
  paidThrough: string | null;
  cancelledAt: string | null;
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
  /** Archivo privado del producto digital (bucket `ditta-digital`). */
  digitalFileName?: string | null;
  digitalFilePath?: string | null;
  digitalFileSize?: number | null;
  digitalFileType?: string | null;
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
  /** Snapshot del archivo digital al momento de la compra. */
  digitalFileName?: string | null;
  digitalFilePath?: string | null;
  digitalFileSize?: number | null;
  digitalFileType?: string | null;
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
  /** Envío por Correo Argentino; null si la entrega se coordina con la tienda. */
  shipping: OrderShipping | null;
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
  /** HMAC del token de recuperación; el token crudo solo viaja por email. */
  passwordResetHash: string | null;
  passwordResetExpiresAt: string | null;
  createdAt: string;
}

/**
 * Estado de intentos fallidos de login por email + IP.
 *
 * `key` es un HMAC: no se guarda el email ni la IP en claro. Al alcanzar
 * `MAX_LOGIN_FAILURES` se fija `lockedUntil` y el contador vuelve a cero para
 * que, al terminar el bloqueo, el usuario tenga intentos nuevos.
 */
export interface LoginAttempt {
  key: string;
  failures: number;
  windowStartedAt: string;
  lockedUntil: string | null;
  updatedAt: string;
}

/** Sesión persistida. `id` es el hash del token; el token crudo solo vive en la cookie. */
export interface UserSession {
  id: string;
  userId: string;
  email: string;
  role: UserRole;
  storeId: string | null;
  createdAt: string;
  expiresAt: string;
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
  sessions: UserSession[];
  loginAttempts: LoginAttempt[];
  storeSubscriptions: StoreSubscription[];
}
