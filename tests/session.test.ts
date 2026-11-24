import { describe, expect, it } from "vitest";
import { decodeSession, encodeSession, type Session } from "@/lib/session";

describe("sesiones firmadas", () => {
  it("codifica y decodifica una sesión de plataforma", () => {
    const session: Session = { role: "platform", email: "admin@ditta.app" };
    expect(decodeSession(encodeSession(session))).toEqual(session);
  });

  it("codifica y decodifica una sesión de tienda", () => {
    const session: Session = {
      role: "store",
      email: "demo@ditta.app",
      storeId: "store-demo",
    };
    expect(decodeSession(encodeSession(session))).toEqual(session);
  });

  it("rechaza valores ausentes o mal formados", () => {
    expect(decodeSession(undefined)).toBeNull();
    expect(decodeSession("")).toBeNull();
    expect(decodeSession("sin-firma")).toBeNull();
    expect(decodeSession("a.b.c")).toBeNull();
  });

  it("rechaza una firma manipulada", () => {
    const token = encodeSession({ role: "platform", email: "admin@ditta.app" });
    const [payload, signature] = token.split(".");
    expect(decodeSession(`${payload}.${signature.slice(0, -2)}xx`)).toBeNull();
  });

  it("rechaza un payload manipulado", () => {
    const token = encodeSession({ role: "platform", email: "admin@ditta.app" });
    const [, signature] = token.split(".");
    const forgedPayload = Buffer.from(
      JSON.stringify({ role: "platform", email: "otro@ditta.app" }),
    ).toString("base64url");

    expect(decodeSession(`${forgedPayload}.${signature}`)).toBeNull();
  });
});
