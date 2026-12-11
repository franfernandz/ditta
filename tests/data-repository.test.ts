import { describe, expect, it } from "vitest";
import { jsonRepository } from "@/lib/data/json-db";
import { supabaseRepository } from "@/lib/data/supabase";
import type { DataRepository } from "@/lib/data/repository";

const methods: Array<keyof DataRepository> = [
  "listStores",
  "getStoreBySlug",
  "getStoreById",
  "createStore",
  "updateStore",
  "listProducts",
  "getProduct",
  "createProduct",
  "updateProduct",
  "archiveProduct",
  "listCoupons",
  "getCoupon",
  "getCouponByCode",
  "createCoupon",
  "updateCoupon",
  "setCouponActive",
  "listOrders",
  "getOrder",
  "createOrder",
  "setOrderPreference",
  "markOrderPaid",
  "markOrderFailed",
  "cancelOrder",
  "updateOrderShipping",
  "listReservations",
  "recordVisit",
  "getAnalytics",
  "getPlatformAnalytics",
  "deleteVisitsBefore",
  "resetDemoData",
  "listUsers",
  "findUserByEmail",
  "getUserById",
  "findUserByPasswordResetHash",
  "createUser",
  "updateUserPassword",
  "setUserPasswordReset",
  "getLoginAttempt",
  "saveLoginAttempt",
  "deleteLoginAttempt",
  "deleteLoginAttemptsBefore",
  "createSession",
  "getSessionById",
  "deleteSession",
  "deleteSessionsForUser",
  "deleteExpiredSessions",
];

const repositories: Array<[string, DataRepository]> = [
  ["json", jsonRepository],
  ["supabase", supabaseRepository],
];

describe.each(repositories)("repositorio %s", (_name, repository) => {
  it.each(methods)("implementa %s", (method) => {
    expect(typeof repository[method]).toBe("function");
  });
});
