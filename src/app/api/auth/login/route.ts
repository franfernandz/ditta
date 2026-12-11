import { NextResponse } from "next/server";
import {
  deleteLoginAttempt,
  findUserByEmail,
  getLoginAttempt,
  saveLoginAttempt,
  updateUserPassword,
} from "@/lib/data/db";
import {
  hashPassword,
  needsPasswordRehash,
  verifyPassword,
} from "@/lib/auth";
import {
  checkLoginThrottle,
  loginAttemptKey,
  loginLockMessage,
  recordLoginFailure,
} from "@/lib/login-throttle";
import { setSession } from "@/lib/session";
import type { LoginAttempt } from "@/lib/types";

/** IP del cliente detrás de Vercel, proxies o un servidor local. */
function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return (
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Completá email y contraseña." },
        { status: 400 },
      );
    }

    const key = loginAttemptKey(email, clientIp(request));

    let attempt: LoginAttempt | null = null;
    try {
      attempt = await getLoginAttempt(key);
    } catch (error) {
      // Si falla la lectura del throttle, denegamos el login para fallo cerrado.
      console.error("login throttle read error", error);
      return NextResponse.json(
        { error: "No pudimos verificar el intento de inicio de sesión." },
        { status: 503 },
      );
    }

    const throttle = checkLoginThrottle(attempt);
    if (throttle.locked) {
      return NextResponse.json(
        {
          error: loginLockMessage(throttle.retryAfterSeconds),
          retryAfterSeconds: throttle.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(throttle.retryAfterSeconds),
          },
        },
      );
    }

    const user = await findUserByEmail(email);



    if (!user || !verifyPassword(password, user.passwordHash)) {
      const next = recordLoginFailure(key, attempt);

      try {
        await saveLoginAttempt(next);
      } catch (error) {
        console.error("login throttle write error", error);
        // Si no se puede guardar el intento, fallo cerrado: bloquear login.
        return NextResponse.json(
          { error: "No pudimos registrar el intento." },
          { status: 503 },
        );
      }

      const failure = checkLoginThrottle(next);
      if (failure.locked) {
        return NextResponse.json(
          {
            error: loginLockMessage(failure.retryAfterSeconds),
            retryAfterSeconds: failure.retryAfterSeconds,
          },
          {
            status: 429,
            headers: {
              "Retry-After": String(failure.retryAfterSeconds),
            },
          },
        );
      }

      return NextResponse.json(
        {
          error: "Email o contraseña incorrectos.",
          attemptsRemaining: failure.attemptsRemaining,
        },
        { status: 401 },
      );
    }

    // Las credenciales son correctas: el contador de fallos de este email + IP
    // deja de aplicar.
    try {
      await deleteLoginAttempt(key);
    } catch (error) {
      console.error("login throttle delete error", error);
    }

    if (user.role === "store" && !user.storeId) {
      return NextResponse.json(
        { error: "Esta cuenta no tiene una tienda asociada." },
        { status: 400 },
      );
    }

    // Migra hashes del esquema anterior (SHA-256 con salt fijo) a scrypt.
    if (needsPasswordRehash(user.passwordHash)) {
      try {
        await updateUserPassword(user.id, hashPassword(password));
      } catch (error) {
        console.error("password rehash error", error);
      }
    }

    await setSession(
      user.role === "platform"
        ? { role: "platform", email: user.email }
        : { role: "store", email: user.email, storeId: user.storeId as string },
      user.id,
    );

    return NextResponse.json({
      redirect: user.role === "platform" ? "/tienda-admin" : "/admin",
    });
  } catch (error) {
    console.error("login error", error);
    return NextResponse.json(
      { error: "No pudimos iniciar sesión." },
      { status: 500 },
    );
  }
}
