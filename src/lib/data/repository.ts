import type {
  Analytics,
  Coupon,
  LoginAttempt,
  Order,
  OrderShipping,
  PaymentMethod,
  Product,
  Reservation,
  Store,
  User,
  UserSession,
  Visit,
  StoreSubscription,
} from "@/lib/types";
import type {
  CheckoutItemInput,
  CouponInput,
  CouponPatch,
  CustomerInput,
  ProductInput,
  SessionInput,
  ShippingSelection,
  StoreInput,
} from "./inputs";
import type { PlatformAnalytics } from "@/lib/platform-analytics";

/**
 * Contrato de acceso a datos que consume la aplicación.
 *
 * La app importa siempre desde `./db` (composition root). Cada backend
 * (`json-db` y `supabase/`) implementa esta interfaz, de modo que las páginas
 * y las rutas de API no dependen de Supabase ni del sistema de archivos.
 */
export interface DataRepository {
  listStores(): Promise<Store[]>;
  getStoreBySlug(slug: string): Promise<Store | null>;
  getStoreById(id: string): Promise<Store | null>;
  createStore(input: StoreInput): Promise<Store>;
  updateStore(
    id: string,
    patch: Partial<Omit<Store, "id" | "createdAt">>,
  ): Promise<Store>;

  createStoreSubscription(
    input: Omit<StoreSubscription, "id" | "createdAt" | "updatedAt">,
  ): Promise<StoreSubscription>;

  getActiveStoreSubscription(
  storeId: string,
): Promise<StoreSubscription | null>;

getStoreSubscriptionByMpPreapprovalId(
  preapprovalId: string,
): Promise<StoreSubscription | null>;

listStoreSubscriptions(
  storeId: string,
): Promise<StoreSubscription[]>;

listExpiredCancelledSubscriptions(
  now: string,
): Promise<StoreSubscription[]>;

  updateStoreSubscription(
    id: string,
    patch: Partial<
      Omit<StoreSubscription, "id" | "storeId" | "createdAt">
    >,
  ): Promise<StoreSubscription>;
  
  listProducts(storeId: string, includeDrafts?: boolean): Promise<Product[]>;
  getProduct(id: string): Promise<Product | null>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(
    id: string,
    patch: Partial<Omit<Product, "id" | "createdAt">>,
  ): Promise<Product>;
  archiveProduct(id: string): Promise<Product>;

  listCoupons(storeId: string): Promise<Coupon[]>;
  getCoupon(id: string): Promise<Coupon | null>;
  getCouponByCode(storeId: string, code: string): Promise<Coupon | null>;
  createCoupon(input: CouponInput): Promise<Coupon>;
  updateCoupon(id: string, patch: CouponPatch): Promise<Coupon>;
  setCouponActive(id: string, active: boolean): Promise<Coupon>;

  listOrders(storeId: string): Promise<Order[]>;
  getOrder(id: string): Promise<Order | null>;
  createOrder(
    storeId: string,
    customer: CustomerInput,
    items: CheckoutItemInput[],
    couponCode?: string | null,
    paymentMethod?: PaymentMethod,
    shipping?: ShippingSelection | null,
  ): Promise<Order>;
  setOrderPreference(id: string, preferenceId: string): Promise<Order>;
  markOrderPaid(id: string): Promise<Order>;
  markOrderFailed(id: string): Promise<Order>;
  cancelOrder(id: string): Promise<Order>;
  updateOrderShipping(id: string, shipping: OrderShipping): Promise<Order>;

  listReservations(
    storeId: string,
    productId?: string,
  ): Promise<Reservation[]>;
  recordVisit(storeId: string, sessionId: string, path: string): Promise<Visit>;
  getAnalytics(storeId: string): Promise<Analytics>;
  getPlatformAnalytics(): Promise<PlatformAnalytics>;
  deleteVisitsBefore(cutoff: string): Promise<number>;
  resetDemoData(): Promise<void>;

  listUsers(): Promise<User[]>;
  findUserByEmail(email: string): Promise<User | null>;
  getUserById(id: string): Promise<User | null>;
  findUserByPasswordResetHash(hash: string): Promise<User | null>;
  createUser(
    input: Omit<
      User,
      "id" | "createdAt" | "passwordResetHash" | "passwordResetExpiresAt"
    >,
  ): Promise<User>;
  updateUserPassword(id: string, passwordHash: string): Promise<User>;
  setUserPasswordReset(
    id: string,
    hash: string | null,
    expiresAt: string | null,
  ): Promise<User>;

  getLoginAttempt(key: string): Promise<LoginAttempt | null>;
  saveLoginAttempt(attempt: LoginAttempt): Promise<void>;
  deleteLoginAttempt(key: string): Promise<void>;
  deleteLoginAttemptsBefore(cutoff: string): Promise<number>;

  createSession(input: SessionInput): Promise<UserSession>;
  getSessionById(id: string): Promise<UserSession | null>;
  deleteSession(id: string): Promise<void>;
  deleteSessionsForUser(userId: string): Promise<void>;
  deleteExpiredSessions(now?: string): Promise<number>;
}
