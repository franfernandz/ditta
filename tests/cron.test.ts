import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prune-server", () => ({ pruneExpiredData: vi.fn() }));

import { pruneExpiredData } from "@/lib/prune-server";
import { GET } from "@/app/api/cron/prune/route";

const result = {
  retentionDays: 365,
  cutoff: "2025-12-10T00:00:00.000Z",
  deletedSessions: 2,
  deletedVisits: 5,
  deletedLoginAttempts: 1,
};

function request(authorization?: string) {
  return new Request("http://localhost/api/cron/prune", {
    headers: authorization ? { Authorization: authorization } : {},
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.CRON_SECRET = "test-cron-secret";
  vi.mocked(pruneExpiredData).mockResolvedValue(result);
});

afterEach(() => {
  delete process.env.CRON_SECRET;
});

describe("cron de retención", () => {
  it("falla cerrado si no hay CRON_SECRET configurado", async () => {
    delete process.env.CRON_SECRET;
    const res = await GET(request("Bearer test-cron-secret"));
    expect(res.status).toBe(503);
    expect(pruneExpiredData).not.toHaveBeenCalled();
  });

  it("rechaza sin Authorization", async () => {
    const res = await GET(request());
    expect(res.status).toBe(401);
    expect(pruneExpiredData).not.toHaveBeenCalled();
  });

  it("rechaza un secreto incorrecto", async () => {
    const res = await GET(request("Bearer otro-secreto"));
    expect(res.status).toBe(401);
    expect(pruneExpiredData).not.toHaveBeenCalled();
  });

  it("ejecuta la limpieza con el secreto correcto", async () => {
    const res = await GET(request("Bearer test-cron-secret"));
    expect(res.status).toBe(200);
    expect(pruneExpiredData).toHaveBeenCalledTimes(1);
    await expect(res.json()).resolves.toEqual({ ok: true, ...result });
  });

  it("devuelve 500 si la limpieza falla", async () => {
    vi.mocked(pruneExpiredData).mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await GET(request("Bearer test-cron-secret"));
    expect(res.status).toBe(500);
  });
});
