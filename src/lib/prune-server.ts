import { deleteExpiredSessions, deleteVisitsBefore } from "@/lib/data/db";

/** Retención por defecto de visitas anónimas (sin PII). */
export const DEFAULT_VISIT_RETENTION_DAYS = 365;

export interface PruneResult {
  retentionDays: number;
  cutoff: string;
  deletedSessions: number;
  deletedVisits: number;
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

/**
 * Limpieza idempotente de datos fuera de retención.
 *
 * Solo borra sesiones vencidas y visitas antiguas. Pedidos, reservas,
 * productos y tiendas quedan intactos: son registros comerciales.
 */
export async function pruneExpiredData(
  now: Date = new Date(),
): Promise<PruneResult> {
  const retentionDays = visitRetentionDays();
  const cutoff = visitsCutoff(now, retentionDays);

  const [deletedSessions, deletedVisits] = await Promise.all([
    deleteExpiredSessions(now.toISOString()),
    deleteVisitsBefore(cutoff),
  ]);

  return {
    retentionDays,
    cutoff,
    deletedSessions,
    deletedVisits,
  };
}
