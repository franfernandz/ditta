import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/data/db", () => ({
  deleteExpiredSessions: vi.fn(),
  deleteVisitsBefore: vi.fn(),
  deleteLoginAttemptsBefore: vi.fn(),
}));

import {
  DEFAULT_VISIT_RETENTION_DAYS,
  loginAttemptsCutoff,
  pruneExpiredData,
  visitRetentionDays,
  visitsCutoff,
} from "@/lib/prune-server";
import {
  deleteExpiredSessions,
  deleteLoginAttemptsBefore,
  deleteVisitsBefore,
} from "@/lib/data/db";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(deleteExpiredSessions).mockResolvedValue(1);
  vi.mocked(deleteVisitsBefore).mockResolvedValue(3);
  vi.mocked(deleteLoginAttemptsBefore).mockResolvedValue(2);
});

afterEach(() => {
  delete process.env.VISIT_RETENTION_DAYS;
});

describe("política de retención", () => {
  it("usa 365 días por defecto", () => {
    expect(visitRetentionDays(undefined)).toBe(DEFAULT_VISIT_RETENTION_DAYS);
    expect(visitRetentionDays("")).toBe(DEFAULT_VISIT_RETENTION_DAYS);
    expect(visitRetentionDays("no-es-numero")).toBe(
      DEFAULT_VISIT_RETENTION_DAYS,
    );
    expect(visitRetentionDays("0")).toBe(DEFAULT_VISIT_RETENTION_DAYS);
    expect(visitRetentionDays("90")).toBe(90);
  });

  it("calcula el corte desde la fecha actual", () => {
    const now = new Date("2026-12-10T12:00:00.000Z");
    expect(visitsCutoff(now, 30)).toBe("2026-11-10T12:00:00.000Z");
    expect(loginAttemptsCutoff(now)).toBe("2026-12-09T12:00:00.000Z");
  });

  it("borra sesiones vencidas, visitas antiguas e intentos de login, y devuelve conteos", async () => {
    process.env.VISIT_RETENTION_DAYS = "90";
    const now = new Date("2026-12-10T12:00:00.000Z");

    const result = await pruneExpiredData(now);

    expect(deleteExpiredSessions).toHaveBeenCalledWith(
      "2026-12-10T12:00:00.000Z",
    );
    expect(deleteVisitsBefore).toHaveBeenCalledWith(
      "2026-09-11T12:00:00.000Z",
    );
    expect(deleteLoginAttemptsBefore).toHaveBeenCalledWith(
      "2026-12-09T12:00:00.000Z",
    );
    expect(result).toEqual({
      retentionDays: 90,
      cutoff: "2026-09-11T12:00:00.000Z",
      deletedSessions: 1,
      deletedVisits: 3,
      deletedLoginAttempts: 2,
    });
  });
});
