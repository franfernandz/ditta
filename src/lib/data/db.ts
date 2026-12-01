import * as jsonDb from "./json-db";
import * as supabaseDb from "./supabase-db";

/**
 * Persistencia conmutable:
 * - Supabase cuando hay URL y service role key (o DITTA_DATA_BACKEND=supabase).
 * - JSON local en `.data/db.json` para demo/desarrollo (DITTA_DATA_BACKEND=json).
 */
const backend = supabaseDb.isSupabaseConfigured() ? supabaseDb : jsonDb;

export type {
  CheckoutItemInput,
  CouponInput,
  CouponPatch,
  CustomerInput,
  ProductInput,
  StoreInput,
} from "./inputs";

export const listStores = backend.listStores;
export const getStoreBySlug = backend.getStoreBySlug;
export const getStoreById = backend.getStoreById;
export const createStore = backend.createStore;
export const updateStore = backend.updateStore;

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

export const listReservations = backend.listReservations;
export const recordVisit = backend.recordVisit;
export const getAnalytics = backend.getAnalytics;
export const resetDemoData = backend.resetDemoData;

export const listUsers = backend.listUsers;
export const findUserByEmail = backend.findUserByEmail;
export const getUserById = backend.getUserById;
export const createUser = backend.createUser;
