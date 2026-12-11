import { NextResponse } from "next/server";
import {
  deleteSessionsForUser,
  findUserByPasswordResetHash,
  updateUserPassword,
} from "@/lib/data/db";
import { hashPassword } from "@/lib/auth";
import {
  hashPasswordResetToken,
  isPasswordResetExpired,
  isValidPassword,
} from "@/lib/password-reset";

const INVALID_TOKEN =
  "El enlace expiró o no es válido. Pedí uno nuevo para continuar.";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      token?: string;
      password?: string;
    };

    const token = body.token?.trim() ?? "";
    const password = body.password ?? "";

    if (!token || !password) {
      return NextResponse.json(
        { error: "El enlace no es válido o falta la contraseña." },
        { status: 400 },
      );
    }

    if (!isValidPassword(password)) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres." },
        { status: 400 },
      );
    }

    const hash = hashPasswordResetToken(token);
    const user = await findUserByPasswordResetHash(hash);

    if (!user || isPasswordResetExpired(user.passwordResetExpiresAt)) {
      return NextResponse.json({ error: INVALID_TOKEN }, { status: 400 });
    }

    await updateUserPassword(user.id, hashPassword(password));

    // Cambiar la contraseña cierra cualquier sesión abierta con la anterior.
    await deleteSessionsForUser(user.id);

    return NextResponse.json({ ok: true, redirect: "/login?reset=ok" });
  } catch (error) {
    console.error("reset password error", error);
    return NextResponse.json(
      { error: "No pudimos cambiar la contraseña. Intentá de nuevo." },
      { status: 500 },
    );
  }
}
