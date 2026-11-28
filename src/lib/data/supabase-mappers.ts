import type {
  Order,
  OrderItem,
  Product,
  Reservation,
  Store,
  User,
  Visit,
} from "@/lib/types";
import type { ProductInput, StoreInput } from "./inputs";
import { normalizeAvailability } from "@/lib/availability";

export interface StoreRow {
  id: string;
  slug: string;
  name: string;
  profile: string;
  photo_url: string | null;
  address: string;
  contact: string;
  whatsapp: string;
  email: string | null;
  theme_id: string;
  instagram_token: string | null;
  mp_access_token: string | null;
  status: string;
  reserve_on_holidays: boolean | null;
  owner_email: string | null;
  delivery_notes: string | null;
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
}

export interface OrderRow {
  id: string;
  store_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  total_cents: number;
  status: string;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  delivery_notes: string | null;
  created_at: string;
  paid_at: string | null;
  order_items?: OrderItemRow[] | null;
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
  created_at: string;
}

export function mapStore(row: StoreRow): Store {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    profile: row.profile,
    photoUrl: row.photo_url,
    address: row.address,
    contact: row.contact,
    whatsapp: row.whatsapp,
    email: row.email,
    themeId: row.theme_id,
    instagramToken: row.instagram_token,
    mpAccessToken: row.mp_access_token,
    status: row.status as Store["status"],
    reserveOnHolidays: row.reserve_on_holidays ?? true,
    ownerEmail: row.owner_email,
    deliveryNotes: row.delivery_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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
  };
}

export function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    storeId: row.store_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    totalCents: row.total_cents,
    status: row.status as Order["status"],
    mpPreferenceId: row.mp_preference_id,
    mpPaymentId: row.mp_payment_id,
    deliveryNotes: row.delivery_notes,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    items: (row.order_items ?? []).map(mapOrderItem),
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
    createdAt: row.created_at,
  };
}

export function toStoreInsert(input: StoreInput) {
  return {
    slug: input.slug,
    name: input.name,
    profile: input.profile,
    photo_url: input.photoUrl,
    address: input.address,
    contact: input.contact,
    whatsapp: input.whatsapp,
    email: input.email,
    theme_id: input.themeId ?? "original",
    instagram_token: input.instagramToken,
    mp_access_token: input.mpAccessToken,
    status: input.status ?? "active",
    reserve_on_holidays: input.reserveOnHolidays ?? true,
    owner_email: input.ownerEmail,
    delivery_notes: input.deliveryNotes,
  };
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
  if ("contact" in patch) row.contact = patch.contact;
  if ("whatsapp" in patch) row.whatsapp = patch.whatsapp;
  if ("email" in patch) row.email = patch.email ?? null;
  if ("themeId" in patch) row.theme_id = patch.themeId;
  if ("instagramToken" in patch) row.instagram_token = patch.instagramToken ?? null;
  if ("mpAccessToken" in patch) row.mp_access_token = patch.mpAccessToken ?? null;
  if ("status" in patch) row.status = patch.status;
  if ("reserveOnHolidays" in patch) row.reserve_on_holidays = patch.reserveOnHolidays;
  if ("ownerEmail" in patch) row.owner_email = patch.ownerEmail ?? null;
  if ("deliveryNotes" in patch) row.delivery_notes = patch.deliveryNotes ?? null;

  return row;
}

export function toProductInsert(input: ProductInput) {
  return {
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
  if ("type" in patch) row.type = patch.type;
  if ("calendarEnabled" in patch) row.calendar_enabled = patch.calendarEnabled;
  if ("durationMinutes" in patch) row.duration_minutes = patch.durationMinutes;
  if ("capacityPerSlot" in patch) row.capacity_per_slot = patch.capacityPerSlot;
  if ("availability" in patch) row.availability = normalizeAvailability(patch.availability);
  if ("status" in patch) row.status = patch.status;

  return row;
}

export function toUserInsert(input: Omit<User, "id" | "createdAt">) {
  return {
    email: input.email.trim().toLowerCase(),
    name: input.name,
    password_hash: input.passwordHash,
    role: input.role,
    store_id: input.storeId,
  };
}
