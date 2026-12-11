
import {
  deleteExpiredSessions,
  deleteLoginAttemptsBefore,
  deleteVisitsBefore,
  listExpiredCancelledSubscriptions,
  getActiveStoreSubscription,
  getStoreById,
  updateStore,
} from "@/lib/data/db";

/** Retención por defecto de visitas anónimas (sin PII). */
export const DEFAULT_VISIT_RETENTION_DAYS = 365;

/** Los intentos de login se conservan 24 horas para auditoría operativa. */
export const LOGIN_ATTEMPT_RETENTION_SECONDS = 24 * 60 * 60;

export interface PruneResult {
  retentionDays: number;
  cutoff: string;
  deletedSessions: number;
  deletedVisits: number;
  deletedLoginAttempts: number;
  expiredSubscriptions: number;
}

export function visitRetentionDays(
  value: string | undefined = process.env.VISIT_RETENTION_DAYS,
): number {
  const parsed = Number(value ?? DEFAULT_VISIT_RETENTION_DAYS);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_VISIT_RETENTION_DAYS;
  }
  return Math.floor(parsed);
}

export function visitsCutoff(
  now: Date = new Date(),
  days: number = visitRetentionDays(),
): string {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

export function loginAttemptsCutoff(now: Date = new Date()): string {
  return new Date(
    now.getTime() - LOGIN_ATTEMPT_RETENTION_SECONDS * 1000,
  ).toISOString();
}

async function expireCancelledSubscriptions(now: Date): Promise<number> {
  const expired = await listExpiredCancelledSubscriptions(
    now.toISOString(),
  );

  let downgraded = 0;

  for (const subscription of expired) {
    const store = await getStoreById(subscription.storeId);

    if (!store || store.plan !== "pro") continue;

    const activeSubscription = await getActiveStoreSubscription(
      subscription.storeId,
    );

    if (activeSubscription) continue;

    await updateStore(subscription.storeId, { plan: "trial" });
    downgraded++;
  }

  return downgraded;
}

/**
 * Limpieza idempotente de datos fuera de retención.
 *
 * Borra sesiones vencidas y visitas antiguas.
 * También devuelve a Trial las tiendas cuyo Premium cancelado ya venció.
 * Pedidos, reservas, productos y tiendas quedan intactos.
 */
export async function pruneExpiredData(
  now: Date = new Date(),
): Promise<PruneResult> {
  const retentionDays = visitRetentionDays();
  const cutoff = visitsCutoff(now, retentionDays);

  const [deletedSessions, deletedVisits, deletedLoginAttempts] =
    await Promise.all([
      deleteExpiredSessions(now.toISOString()),
      deleteVisitsBefore(cutoff),
      deleteLoginAttemptsBefore(loginAttemptsCutoff(now)),
    ]);

  const expiredSubscriptions = await expireCancelledSubscriptions(now);

  return {
    retentionDays,
    cutoff,
    deletedSessions,
    deletedVisits,
    deletedLoginAttempts,
    expiredSubscriptions,
  };
}
