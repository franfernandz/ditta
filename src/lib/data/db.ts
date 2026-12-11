import * as jsonDb from "./json-db";
import * as supabase from "./supabase";
import type { DataRepository } from "./repository";

/**
 * Composition root de la capa de datos.
 *
 * La aplicación importa siempre desde `@/lib/data/db` y no conoce qué backend
 * está activo. Cada adaptador implementa `DataRepository`; acá se elige uno
 * una sola vez:
 * - Supabase cuando hay URL y service role key (o DITTA_DATA_BACKEND=supabase).
 * - JSON local en `.data/db.json` para demo/desarrollo (DITTA_DATA_BACKEND=json).
 */
const backend: DataRepository = supabase.isSupabaseConfigured()
  ? supabase.supabaseRepository
  : jsonDb.jsonRepository;

export type {
  CheckoutItemInput,
  CouponInput,
  CouponPatch,
  CustomerInput,
  ProductInput,
  StoreInput,
} from "./inputs";
export type { DataRepository } from "./repository";

export const listStores = backend.listStores;
export const getStoreBySlug = backend.getStoreBySlug;
export const getStoreById = backend.getStoreById;
export const createStore = backend.createStore;
export const updateStore = backend.updateStore;

export const createStoreSubscription = backend.createStoreSubscription;
export const getActiveStoreSubscription = backend.getActiveStoreSubscription;
export const getStoreSubscriptionByMpPreapprovalId =
  backend.getStoreSubscriptionByMpPreapprovalId;
export const listStoreSubscriptions = backend.listStoreSubscriptions;
export const listExpiredCancelledSubscriptions =
  backend.listExpiredCancelledSubscriptions;
export const updateStoreSubscription = backend.updateStoreSubscription;

export const listProducts = backend.listProducts;
export const getProduct = backend.getProduct;
export const createProduct = backend.createProduct;
export const updateProduct = backend.updateProduct;
export const archiveProduct = backend.archiveProduct;

export const listCoupons = backend.listCoupons;
export const getCoupon = backend.getCoupon;
export const getCouponByCode = backend.getCouponByCode;
export const createCoupon = backend.createCoupon;
export const updateCoupon = backend.updateCoupon;
export const setCouponActive = backend.setCouponActive;

export const listOrders = backend.listOrders;
export const getOrder = backend.getOrder;
export const createOrder = backend.createOrder;
export const setOrderPreference = backend.setOrderPreference;
export const markOrderPaid = backend.markOrderPaid;
export const markOrderFailed = backend.markOrderFailed;
export const cancelOrder = backend.cancelOrder;
export const updateOrderShipping = backend.updateOrderShipping;

export const listReservations = backend.listReservations;
export const recordVisit = backend.recordVisit;
export const getAnalytics = backend.getAnalytics;
export const getPlatformAnalytics = backend.getPlatformAnalytics;
export const deleteVisitsBefore = backend.deleteVisitsBefore;
export const resetDemoData = backend.resetDemoData;

export const listUsers = backend.listUsers;
export const findUserByEmail = backend.findUserByEmail;
export const getUserById = backend.getUserById;
export const findUserByPasswordResetHash = backend.findUserByPasswordResetHash;
export const createUser = backend.createUser;
export const updateUserPassword = backend.updateUserPassword;
export const setUserPasswordReset = backend.setUserPasswordReset;

export const getLoginAttempt = backend.getLoginAttempt;
export const saveLoginAttempt = backend.saveLoginAttempt;
export const deleteLoginAttempt = backend.deleteLoginAttempt;
export const deleteLoginAttemptsBefore = backend.deleteLoginAttemptsBefore;

export const createSession = backend.createSession;
export const getSessionById = backend.getSessionById;
export const deleteSession = backend.deleteSession;
export const deleteSessionsForUser = backend.deleteSessionsForUser;
export const deleteExpiredSessions = backend.deleteExpiredSessions;
