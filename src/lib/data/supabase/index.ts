import type { DataRepository } from "../repository";
import * as analytics from "./analytics";
import * as coupons from "./coupons";
import * as loginAttempts from "./login-attempts";
import * as orders from "./orders";
import * as platform from "./platform";
import * as products from "./products";
import * as reservations from "./reservations";
import * as sessions from "./sessions";
import * as stores from "./stores";
import * as system from "./system";
import * as users from "./users";
import * as storeSubscriptions from "./store-subscriptions";

export { isSupabaseConfigured } from "./client";

/**
 * Adaptador Supabase. Solo compone las operaciones de los módulos de
 * infraestructura; no contiene consultas ni reglas de negocio propias.
 */
export const supabaseRepository: DataRepository = {
  listStores: stores.listStores,
  getStoreBySlug: stores.getStoreBySlug,
  getStoreById: stores.getStoreById,
  createStore: stores.createStore,
  updateStore: stores.updateStore,
  createStoreSubscription: storeSubscriptions.createStoreSubscription,
  getActiveStoreSubscription: storeSubscriptions.getActiveStoreSubscription,
  getStoreSubscriptionByMpPreapprovalId:
  storeSubscriptions.getStoreSubscriptionByMpPreapprovalId,
  listStoreSubscriptions: storeSubscriptions.listStoreSubscriptions,
  listExpiredCancelledSubscriptions:
  storeSubscriptions.listExpiredCancelledSubscriptions,
  updateStoreSubscription: storeSubscriptions.updateStoreSubscription,

  listProducts: products.listProducts,
  getProduct: products.getProduct,
  createProduct: products.createProduct,
  updateProduct: products.updateProduct,
  archiveProduct: products.archiveProduct,

  listCoupons: coupons.listCoupons,
  getCoupon: coupons.getCoupon,
  getCouponByCode: coupons.getCouponByCode,
  createCoupon: coupons.createCoupon,
  updateCoupon: coupons.updateCoupon,
  setCouponActive: coupons.setCouponActive,

  listOrders: orders.listOrders,
  getOrder: orders.getOrder,
  createOrder: orders.createOrder,
  setOrderPreference: orders.setOrderPreference,
  markOrderPaid: orders.markOrderPaid,
  markOrderFailed: orders.markOrderFailed,
  cancelOrder: orders.cancelOrder,
  updateOrderShipping: orders.updateOrderShipping,

  listReservations: reservations.listReservations,
  recordVisit: analytics.recordVisit,
  getAnalytics: analytics.getAnalytics,
  getPlatformAnalytics: platform.getPlatformAnalytics,
  deleteVisitsBefore: analytics.deleteVisitsBefore,
  resetDemoData: system.resetDemoData,

  listUsers: users.listUsers,
  findUserByEmail: users.findUserByEmail,
  getUserById: users.getUserById,
  findUserByPasswordResetHash: users.findUserByPasswordResetHash,
  createUser: users.createUser,
  updateUserPassword: users.updateUserPassword,
  setUserPasswordReset: users.setUserPasswordReset,

  getLoginAttempt: loginAttempts.getLoginAttempt,
  saveLoginAttempt: loginAttempts.saveLoginAttempt,
  deleteLoginAttempt: loginAttempts.deleteLoginAttempt,
  deleteLoginAttemptsBefore: loginAttempts.deleteLoginAttemptsBefore,

  createSession: sessions.createSession,
  getSessionById: sessions.getSessionById,
  deleteSession: sessions.deleteSession,
  deleteSessionsForUser: sessions.deleteSessionsForUser,
  deleteExpiredSessions: sessions.deleteExpiredSessions,
};
