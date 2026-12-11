import { NextResponse } from "next/server";
import { findUserByEmail, setUserPasswordReset } from "@/lib/data/db";
import { sendEmail } from "@/lib/email";
import {
  buildPasswordResetEmail,
  createPasswordResetToken,
  hashPasswordResetToken,
  passwordResetExpiresAt,
  passwordResetUrl,
} from "@/lib/password-reset";

/**
 * Respuesta uniforme: no revela si el email tiene cuenta o no.
 */
const GENERIC_MESSAGE =
  "Si el email está registrado, te enviamos un enlace para restablecer la contraseña.";

function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = body.email?.trim().toLowerCase() ?? "";

    if (!email) {
      return NextResponse.json(
        { error: "Ingresá tu email." },
        { status: 400 },
      );
    }

    // Un email con formato inválido tampoco revela si existe: misma respuesta.
    if (!isEmail(email)) {
      return NextResponse.json({ ok: true, message: GENERIC_MESSAGE });
    }

    const user = await findUserByEmail(email);
    let resetUrl: string | undefined;

    if (user) {
      const token = createPasswordResetToken();
      const hash = hashPasswordResetToken(token);
      const expiresAt = passwordResetExpiresAt();

      await setUserPasswordReset(user.id, hash, expiresAt);

      resetUrl = passwordResetUrl(token);
      const sent = await sendEmail(
        buildPasswordResetEmail(user.email, resetUrl),
      );

      if (!sent) {
        console.warn(
          "password reset: no se pudo enviar el email; configurá RESEND_API_KEY y EMAIL_FROM.",
        );
      }
    }

    // En desarrollo se devuelve el enlace para poder probar sin proveedor de
    // email. En producción la respuesta nunca incluye el token.
    const devResetUrl =
      process.env.NODE_ENV !== "production" ? resetUrl : undefined;

    return NextResponse.json({
      ok: true,
      message: GENERIC_MESSAGE,
      ...(devResetUrl ? { resetUrl: devResetUrl } : {}),
    });
  } catch (error) {
    console.error("forgot password error", error);
    return NextResponse.json(
      { error: "No pudimos procesar la solicitud." },
      { status: 500 },
    );
  }
}
