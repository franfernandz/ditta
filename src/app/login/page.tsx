import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "@/components/auth/login-form";
import { BrandMark } from "@/components/brand-mark";

export const metadata = { title: "Ingresar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const session = await getSession();
  if (session?.role === "platform") redirect("/tienda-admin");
  if (session?.role === "store") redirect("/admin");

  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-100 px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-2 font-heading text-lg font-bold"
        >
          <BrandMark />
          Ditta
        </Link>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-semibold">Ingresar</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Acceso para administradores de tienda y para el equipo de Ditta.
          </p>
          {params.reset === "ok" ? (
            <p
              role="status"
              className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            >
              Tu contraseña se actualizó. Ingresá con la nueva.
            </p>
          ) : null}
          <LoginForm />
          <p className="mt-4 text-center text-sm text-neutral-600">
            <Link
              href="/forgot-password"
              className="font-medium text-neutral-900 underline"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </p>
        </div>
        <p className="mt-4 text-center text-sm text-neutral-600">
          ¿Todavía no tenés tienda?{" "}
          <Link href="/register" className="font-medium text-neutral-900 underline">
            Creala gratis
          </Link>
        </p>
      </div>
    </main>
  );
}
