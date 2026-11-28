import { NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/data/db";
import { verifyPassword } from "@/lib/auth";
import { setSession } from "@/lib/session";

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

    const user = await findUserByEmail(email);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Email o contraseña incorrectos." },
        { status: 401 },
      );
    }

    if (user.role === "store" && !user.storeId) {
      return NextResponse.json(
        { error: "Esta cuenta no tiene una tienda asociada." },
        { status: 400 },
      );
    }

    await setSession(
      user.role === "platform"
        ? { role: "platform", email: user.email }
        : { role: "store", email: user.email, storeId: user.storeId as string },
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
