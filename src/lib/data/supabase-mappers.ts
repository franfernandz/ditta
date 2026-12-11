import type {
  Coupon,
  LoginAttempt,
  Order,
  OrderItem,
  Product,
  Reservation,
  Store,
  StoreSubscription,
  User,
  UserSession,
  Visit,
} from "@/lib/types";
import type {
  CouponInput,
  CouponPatch,
  ProductInput,
  SessionInput,
  StoreInput,
} from "./inputs";
import { normalizeAvailability } from "@/lib/availability";

export interface StoreRow {
  id: string;
  slug: string;
  name: string;
  profile: string;
  photo_url: string | null;
  address: string;
  category: string | null;
  neighborhood: string | null;
  province: string | null;
  latitude: number | null;
  longitude: number | null;
  contact: string;
  whatsapp: string;
  email: string | null;
  theme_id: string;
  instagram_token: string | null;
  mp_access_token: string | null;
  mp_refresh_token: string | null;
  mp_user_id: string | null;
  mp_token_expires_at: string | null;
  mp_scope: string | null;
  mp_connected_at: string | null;
  mp_connection_status: string | null;
  transfer_alias: string | null;
  transfer_discount_percent: number | null;
  status: string;
  plan: string | null;
  reserve_on_holidays: boolean | null;
  owner_email: string | null;
  delivery_notes: string | null;
  mi_correo_enabled: boolean | null;
  mi_correo_environment: string | null;
  mi_correo_customer_id: string | null;
  mi_correo_user: string | null;
  mi_correo_password: string | null;
  mi_correo_origin_postal_code: string | null;
  package_weight_grams: number | null;
  package_height_cm: number | null;
  package_width_cm: number | null;
  package_length_cm: number | null;
  created_at: string;
  updated_at: string;
}

export interface StoreSubscriptionRow {
  id: string;
  store_id: string;
  plan_interval: string;
  amount_ars: number;
  status: string;
  mp_preapproval_id: string | null;
  payer_email: string | null;
  started_at: string | null;
  next_payment_date: string | null;
  paid_through: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  store_id: string;
  name: string;
  description: string;
  price_cents: number;
  stock: number;
  image_url: string | null;
  digital_file_name?: string | null;
  digital_file_path?: string | null;
  digital_file_size?: number | null;
  digital_file_type?: string | null;
  type: string;
  calendar_enabled: boolean;
  duration_minutes: number;
  capacity_per_slot: number;
  availability: unknown;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  name: string;
  quantity: number;
  unit_price_cents: number;
  reservation_id: string | null;
  slot_label: string | null;
  digital_file_name?: string | null;
  digital_file_path?: string | null;
  digital_file_size?: number | null;
  digital_file_type?: string | null;
}

export interface OrderRow {
  id: string;
  store_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  subtotal_cents: number | null;
  discount_cents: number | null;
  transfer_discount_cents: number | null;
  transfer_discount_percent: number | null;
  transfer_alias: string | null;
  total_cents: number;
  coupon_id: string | null;
  coupon_code: string | null;
  payment_method: string | null;
  status: string;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  delivery_notes: string | null;
  shipping: Order["shipping"];
  created_at: string;
  paid_at: string | null;
  order_items?: OrderItemRow[] | null;
}

export interface CouponRow {
  id: string;
  store_id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  scope: string;
  product_ids: string[] | null;
  expires_at: string | null;
  max_uses: number | null;
  used_count: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReservationRow {
  id: string;
  store_id: string;
  product_id: string;
  slot_start: string;
  slot_end: string;
  capacity: number;
  status: string;
  order_id: string | null;
  created_at: string;
}

export interface VisitRow {
  id: string;
  store_id: string;
  session_id: string;
  path: string;
  created_at: string;
}

export interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: string;
  store_id: string | null;
  password_reset_hash?: string | null;
  password_reset_expires_at?: string | null;
  created_at: string;
}

export interface LoginAttemptRow {
  key: string;
  failures: number;
  window_started_at: string;
  locked_until: string | null;
  updated_at: string;
}

export interface SessionRow {
  id: string;
  user_id: string;
  email: string;
  role: string;
  store_id: string | null;
  created_at: string;
  expires_at: string;
}

export function mapStore(row: StoreRow): Store {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    profile: row.profile,
    photoUrl: row.photo_url,
    address: row.address,
    category: row.category ?? "Otros",
    neighborhood: row.neighborhood ?? "",
    province: row.province ?? "",
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    contact: row.contact,
    whatsapp: row.whatsapp,
    email: row.email,
    themeId: row.theme_id,
    instagramToken: row.instagram_token,
    mpAccessToken: row.mp_access_token,
    mpRefreshToken: row.mp_refresh_token ?? null,
    mpUserId: row.mp_user_id ?? null,
    mpTokenExpiresAt: row.mp_token_expires_at ?? null,
    mpScope: row.mp_scope ?? null,
    mpConnectedAt: row.mp_connected_at ?? null,
    mpConnectionStatus:
      row.mp_connection_status === "connected" ||
      row.mp_connection_status === "expired" ||
      row.mp_connection_status === "revoked"
        ? row.mp_connection_status
        : null,
    transferAlias: row.transfer_alias ?? null,
    transferDiscountPercent: row.transfer_discount_percent ?? 0,
    status: row.status as Store["status"],
    plan: row.plan === "trial" ? "trial" : "pro",
    reserveOnHolidays: row.reserve_on_holidays ?? true,
    ownerEmail: row.owner_email,
    deliveryNotes: row.delivery_notes,
    miCorreoEnabled: row.mi_correo_enabled ?? false,
    miCorreoEnvironment:
      row.mi_correo_environment === "production" ? "production" : "test",
    miCorreoCustomerId: row.mi_correo_customer_id ?? null,
    miCorreoUser: row.mi_correo_user ?? null,
    miCorreoPassword: row.mi_correo_password ?? null,
    miCorreoOriginPostalCode: row.mi_correo_origin_postal_code ?? null,
    packageWeightGrams: row.package_weight_grams ?? 1000,
    packageHeightCm: row.package_height_cm ?? 20,
    packageWidthCm: row.package_width_cm ?? 20,
    packageLengthCm: row.package_length_cm ?? 20,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapStoreSubscription(
  row: StoreSubscriptionRow,
): StoreSubscription {
  return {
    id: row.id,
    storeId: row.store_id,
    planInterval: row.plan_interval as StoreSubscription["planInterval"],
    amountArs: row.amount_ars,
    status: row.status as StoreSubscription["status"],
    mpPreapprovalId: row.mp_preapproval_id,
    payerEmail: row.payer_email,
    startedAt: row.started_at,
    nextPaymentDate: row.next_payment_date,
    paidThrough: row.paid_through,
    cancelledAt: row.cancelled_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
export function toStoreSubscriptionInsert(
  input: Omit<StoreSubscription, "id" | "createdAt" | "updatedAt">,
) {
  return {
    store_id: input.storeId,
    plan_interval: input.planInterval,
    amount_ars: input.amountArs,
    status: input.status,
    mp_preapproval_id: input.mpPreapprovalId,
    payer_email: input.payerEmail,
    started_at: input.startedAt,
    next_payment_date: input.nextPaymentDate,
    paid_through: input.paidThrough,
    cancelled_at: input.cancelledAt,
  };
}
export function toStoreSubscriptionPatch(
  patch: Partial<
    Omit<StoreSubscription, "id" | "storeId" | "createdAt">
  >,
): Partial<StoreSubscriptionRow> {
  const row: Partial<StoreSubscriptionRow> = {
    updated_at: new Date().toISOString(),
  };

  if ("planInterval" in patch) row.plan_interval = patch.planInterval!;
  if ("amountArs" in patch) row.amount_ars = patch.amountArs!;
  if ("status" in patch) row.status = patch.status!;
  if ("mpPreapprovalId" in patch) {
    row.mp_preapproval_id = patch.mpPreapprovalId ?? null;
  }
  if ("payerEmail" in patch) row.payer_email = patch.payerEmail ?? null;
  if ("startedAt" in patch) row.started_at = patch.startedAt ?? null;
  if ("nextPaymentDate" in patch) {
    row.next_payment_date = patch.nextPaymentDate ?? null;
  }
  if ("paidThrough" in patch) {
    row.paid_through = patch.paidThrough ?? null;
  }
  if ("cancelledAt" in patch) row.cancelled_at = patch.cancelledAt ?? null;

  return row;
}

export function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    storeId: row.store_id,
    name: row.name,
    description: row.description,
    priceCents: row.price_cents,
    stock: row.stock,
    imageUrl: row.image_url,
    digitalFileName: row.digital_file_name ?? null,
    digitalFilePath: row.digital_file_path ?? null,
    digitalFileSize: row.digital_file_size ?? null,
    digitalFileType: row.digital_file_type ?? null,
    type: row.type as Product["type"],
    calendarEnabled: row.calendar_enabled,
    durationMinutes: row.duration_minutes,
    capacityPerSlot: row.capacity_per_slot,
    availability: normalizeAvailability(row.availability),
    status: row.status as Product["status"],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOrderItem(row: OrderItemRow): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    name: row.name,
    quantity: row.quantity,
    unitPriceCents: row.unit_price_cents,
    reservationId: row.reservation_id,
    slotLabel: row.slot_label,
    digitalFileName: row.digital_file_name ?? null,
    digitalFilePath: row.digital_file_path ?? null,
    digitalFileSize: row.digital_file_size ?? null,
    digitalFileType: row.digital_file_type ?? null,
  };
}

export function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    storeId: row.store_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    subtotalCents: row.subtotal_cents ?? row.total_cents,
    discountCents: row.discount_cents ?? 0,
    transferDiscountCents: row.transfer_discount_cents ?? 0,
    transferDiscountPercent: row.transfer_discount_percent ?? 0,
    transferAlias: row.transfer_alias ?? null,
    totalCents: row.total_cents,
    couponId: row.coupon_id ?? null,
    couponCode: row.coupon_code ?? null,
    paymentMethod:
      row.payment_method === "transfer" ? "transfer" : "mercadopago",
    status: row.status as Order["status"],
    mpPreferenceId: row.mp_preference_id,
    mpPaymentId: row.mp_payment_id,
    deliveryNotes: row.delivery_notes,
    shipping: row.shipping ?? null,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    items: (row.order_items ?? []).map(mapOrderItem),
  };
}

export function mapCoupon(row: CouponRow): Coupon {
  return {
    id: row.id,
    storeId: row.store_id,
    code: row.code,
    discountType: row.discount_type as Coupon["discountType"],
    discountValue: row.discount_value,
    scope: row.scope as Coupon["scope"],
    productIds: row.product_ids ?? [],
    expiresAt: row.expires_at,
    maxUses: row.max_uses,
    usedCount: row.used_count,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapReservation(row: ReservationRow): Reservation {
  return {
    id: row.id,
    storeId: row.store_id,
    productId: row.product_id,
    slotStart: row.slot_start,
    slotEnd: row.slot_end,
    capacity: row.capacity,
    status: row.status as Reservation["status"],
    orderId: row.order_id,
    createdAt: row.created_at,
  };
}

export function mapVisit(row: VisitRow): Visit {
  return {
    id: row.id,
    storeId: row.store_id,
    sessionId: row.session_id,
    path: row.path,
    createdAt: row.created_at,
  };
}

export function mapUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    role: row.role as User["role"],
    storeId: row.store_id,
    passwordResetHash: row.password_reset_hash ?? null,
    passwordResetExpiresAt: row.password_reset_expires_at ?? null,
    createdAt: row.created_at,
  };
}

export function mapLoginAttempt(row: LoginAttemptRow): LoginAttempt {
  return {
    key: row.key,
    failures: row.failures,
    windowStartedAt: row.window_started_at,
    lockedUntil: row.locked_until,
    updatedAt: row.updated_at,
  };
}

export function toLoginAttemptInsert(attempt: LoginAttempt) {
  return {
    key: attempt.key,
    failures: attempt.failures,
    window_started_at: attempt.windowStartedAt,
    locked_until: attempt.lockedUntil,
    updated_at: attempt.updatedAt,
  };
}

export function toStoreInsert(input: StoreInput) {
  const row: Record<string, unknown> = {
    slug: input.slug,
    name: input.name,
    profile: input.profile,
    photo_url: input.photoUrl,
    address: input.address,
    category: input.category,
    neighborhood: input.neighborhood,
    province: input.province,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    contact: input.contact,
    whatsapp: input.whatsapp,
    email: input.email,
    theme_id: input.themeId ?? "original",
    instagram_token: input.instagramToken,
    mp_access_token: input.mpAccessToken,
    transfer_alias: input.transferAlias ?? null,
    transfer_discount_percent: input.transferDiscountPercent ?? 0,
    status: input.status ?? "active",
    plan: input.plan ?? "trial",
    reserve_on_holidays: input.reserveOnHolidays ?? true,
    owner_email: input.ownerEmail,
    delivery_notes: input.deliveryNotes,
  };

  // Las columnas de MiCorreo y del paquete solo se envían si el alta las
  // define. En instalaciones sin la migración, el insert no las menciona.
  if (input.miCorreoEnabled !== undefined) {
    row.mi_correo_enabled = input.miCorreoEnabled;
  }
  if (input.miCorreoEnvironment !== undefined) {
    row.mi_correo_environment = input.miCorreoEnvironment;
  }
  if (input.miCorreoCustomerId !== undefined) {
    row.mi_correo_customer_id = input.miCorreoCustomerId;
  }
  if (input.miCorreoUser !== undefined) {
    row.mi_correo_user = input.miCorreoUser;
  }
  if (input.miCorreoPassword !== undefined) {
    row.mi_correo_password = input.miCorreoPassword;
  }
  if (input.miCorreoOriginPostalCode !== undefined) {
    row.mi_correo_origin_postal_code = input.miCorreoOriginPostalCode;
  }
  if (input.packageWeightGrams !== undefined) {
    row.package_weight_grams = input.packageWeightGrams;
  }
  if (input.packageHeightCm !== undefined) {
    row.package_height_cm = input.packageHeightCm;
  }
  if (input.packageWidthCm !== undefined) {
    row.package_width_cm = input.packageWidthCm;
  }
  if (input.packageLengthCm !== undefined) {
    row.package_length_cm = input.packageLengthCm;
  }

  return row;
}

export function toStorePatch(
  patch: Partial<Omit<Store, "id" | "createdAt" | "updatedAt">>,
): Partial<StoreRow> {
  const row: Partial<StoreRow> = { updated_at: new Date().toISOString() };

  if ("slug" in patch) row.slug = patch.slug;
  if ("name" in patch) row.name = patch.name;
  if ("profile" in patch) row.profile = patch.profile;
  if ("photoUrl" in patch) row.photo_url = patch.photoUrl ?? null;
  if ("address" in patch) row.address = patch.address;
  if ("category" in patch) row.category = patch.category;
  if ("neighborhood" in patch) row.neighborhood = patch.neighborhood;
  if ("province" in patch) row.province = patch.province;
  if ("latitude" in patch) row.latitude = patch.latitude ?? null;
  if ("longitude" in patch) row.longitude = patch.longitude ?? null;
  if ("contact" in patch) row.contact = patch.contact;
  if ("whatsapp" in patch) row.whatsapp = patch.whatsapp;
  if ("email" in patch) row.email = patch.email ?? null;
  if ("themeId" in patch) row.theme_id = patch.themeId;
  if ("instagramToken" in patch) row.instagram_token = patch.instagramToken ?? null;
  if ("mpAccessToken" in patch) row.mp_access_token = patch.mpAccessToken ?? null;
  if ("mpRefreshToken" in patch) {
    row.mp_refresh_token = patch.mpRefreshToken ?? null;
  }
  if ("mpUserId" in patch) row.mp_user_id = patch.mpUserId ?? null;
  if ("mpTokenExpiresAt" in patch) {
    row.mp_token_expires_at = patch.mpTokenExpiresAt ?? null;
  }
  if ("mpScope" in patch) row.mp_scope = patch.mpScope ?? null;
  if ("mpConnectedAt" in patch) {
    row.mp_connected_at = patch.mpConnectedAt ?? null;
  }
  if ("mpConnectionStatus" in patch) {
    row.mp_connection_status = patch.mpConnectionStatus ?? null;
  }
  if ("transferAlias" in patch) row.transfer_alias = patch.transferAlias ?? null;
  if ("transferDiscountPercent" in patch) {
    row.transfer_discount_percent = patch.transferDiscountPercent;
  }
  if ("status" in patch) row.status = patch.status;
  if ("plan" in patch) row.plan = patch.plan;
  if ("reserveOnHolidays" in patch) row.reserve_on_holidays = patch.reserveOnHolidays;
  if ("ownerEmail" in patch) row.owner_email = patch.ownerEmail ?? null;
  if ("deliveryNotes" in patch) row.delivery_notes = patch.deliveryNotes ?? null;
  if ("miCorreoEnabled" in patch) {
    row.mi_correo_enabled = patch.miCorreoEnabled ?? false;
  }
  if ("miCorreoEnvironment" in patch) {
    row.mi_correo_environment = patch.miCorreoEnvironment;
  }
  if ("miCorreoCustomerId" in patch) {
    row.mi_correo_customer_id = patch.miCorreoCustomerId ?? null;
  }
  if ("miCorreoUser" in patch) {
    row.mi_correo_user = patch.miCorreoUser ?? null;
  }
  if ("miCorreoPassword" in patch) {
    row.mi_correo_password = patch.miCorreoPassword ?? null;
  }
  if ("miCorreoOriginPostalCode" in patch) {
    row.mi_correo_origin_postal_code = patch.miCorreoOriginPostalCode ?? null;
  }
  if ("packageWeightGrams" in patch) {
    row.package_weight_grams = patch.packageWeightGrams;
  }
  if ("packageHeightCm" in patch) {
    row.package_height_cm = patch.packageHeightCm;
  }
  if ("packageWidthCm" in patch) {
    row.package_width_cm = patch.packageWidthCm;
  }
  if ("packageLengthCm" in patch) {
    row.package_length_cm = patch.packageLengthCm;
  }

  return row;
}

export function toProductInsert(input: ProductInput) {
  const row: Record<string, unknown> = {
    store_id: input.storeId,
    name: input.name,
    description: input.description,
    price_cents: input.priceCents,
    stock: input.stock,
    image_url: input.imageUrl,
    type: input.type,
    calendar_enabled: input.calendarEnabled,
    duration_minutes: input.durationMinutes,
    capacity_per_slot: input.capacityPerSlot,
    availability: normalizeAvailability(input.availability),
    status: input.status,
  };

  // Las columnas digitales solo se envían cuando hay archivo. Así el alta de
  // productos físicos sigue funcionando en bases sin la migración.
  if (input.digitalFilePath) {
    row.digital_file_name = input.digitalFileName ?? null;
    row.digital_file_path = input.digitalFilePath;
    row.digital_file_size = input.digitalFileSize ?? null;
    row.digital_file_type = input.digitalFileType ?? null;
  }

  return row;
}

export function toProductPatch(
  patch: Partial<Omit<Product, "id" | "createdAt" | "updatedAt">>,
): Partial<ProductRow> {
  const row: Partial<ProductRow> = { updated_at: new Date().toISOString() };

  if ("storeId" in patch) row.store_id = patch.storeId;
  if ("name" in patch) row.name = patch.name;
  if ("description" in patch) row.description = patch.description;
  if ("priceCents" in patch) row.price_cents = patch.priceCents;
  if ("stock" in patch) row.stock = patch.stock;
  if ("imageUrl" in patch) row.image_url = patch.imageUrl ?? null;
  if ("digitalFileName" in patch) {
    row.digital_file_name = patch.digitalFileName ?? null;
  }
  if ("digitalFilePath" in patch) {
    row.digital_file_path = patch.digitalFilePath ?? null;
  }
  if ("digitalFileSize" in patch) {
    row.digital_file_size = patch.digitalFileSize ?? null;
  }
  if ("digitalFileType" in patch) {
    row.digital_file_type = patch.digitalFileType ?? null;
  }
  if ("type" in patch) row.type = patch.type;
  if ("calendarEnabled" in patch) row.calendar_enabled = patch.calendarEnabled;
  if ("durationMinutes" in patch) row.duration_minutes = patch.durationMinutes;
  if ("capacityPerSlot" in patch) row.capacity_per_slot = patch.capacityPerSlot;
  if ("availability" in patch) row.availability = normalizeAvailability(patch.availability);
  if ("status" in patch) row.status = patch.status;

  return row;
}

export function toOrderItemRow(item: OrderItem): OrderItemRow {
  const row: OrderItemRow = {
    id: item.id,
    order_id: item.orderId,
    product_id: item.productId,
    name: item.name,
    quantity: item.quantity,
    unit_price_cents: item.unitPriceCents,
    reservation_id: item.reservationId,
    slot_label: item.slotLabel,
  };

  // Snapshot del archivo: se guarda solo en ítems digitales para mantener la
  // compatibilidad con bases creadas antes de esta feature.
  if (item.digitalFilePath) {
    row.digital_file_name = item.digitalFileName ?? null;
    row.digital_file_path = item.digitalFilePath;
    row.digital_file_size = item.digitalFileSize ?? null;
    row.digital_file_type = item.digitalFileType ?? null;
  }

  return row;
}

export function toReservationRow(reservation: Reservation): ReservationRow {
  return {
    id: reservation.id,
    store_id: reservation.storeId,
    product_id: reservation.productId,
    slot_start: reservation.slotStart,
    slot_end: reservation.slotEnd,
    capacity: reservation.capacity,
    status: reservation.status,
    order_id: reservation.orderId,
    created_at: reservation.createdAt,
  };
}

export function toUserInsert(
  input: Omit<
    User,
    "id" | "createdAt" | "passwordResetHash" | "passwordResetExpiresAt"
  >,
) {
  return {
    email: input.email.trim().toLowerCase(),
    name: input.name,
    password_hash: input.passwordHash,
    role: input.role,
    store_id: input.storeId,
  };
}

export function mapSession(row: SessionRow): UserSession {
  return {
    id: row.id,
    userId: row.user_id,
    email: row.email,
    role: row.role as UserSession["role"],
    storeId: row.store_id,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

export function toSessionInsert(input: SessionInput) {
  return {
    id: input.id,
    user_id: input.userId,
    email: input.email,
    role: input.role,
    store_id: input.storeId,
    expires_at: input.expiresAt,
  };
}

export function toCouponInsert(input: CouponInput) {
  return {
    store_id: input.storeId,
    code: input.code.trim().toUpperCase(),
    discount_type: input.discountType,
    discount_value: input.discountValue,
    scope: input.scope,
    product_ids: input.scope === "store" ? [] : [...new Set(input.productIds ?? [])],
    expires_at: input.expiresAt ?? null,
    max_uses: input.maxUses ?? null,
    used_count: 0,
    active: input.active ?? true,
  };
}

export function toCouponPatch(patch: CouponPatch): Partial<CouponRow> {
  const row: Partial<CouponRow> = { updated_at: new Date().toISOString() };

  if ("code" in patch && patch.code) row.code = patch.code.trim().toUpperCase();
  if ("active" in patch && typeof patch.active === "boolean") {
    row.active = patch.active;
  }
  if ("expiresAt" in patch) row.expires_at = patch.expiresAt ?? null;
  if ("maxUses" in patch) row.max_uses = patch.maxUses ?? null;

  return row;
}
