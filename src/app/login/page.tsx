import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Ingresar" };

export default async function LoginPage() {
  const session = await getSession();
  if (session?.role === "platform") redirect("/tienda-admin");
  if (session?.role === "store") redirect("/admin");

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-100 px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-2 text-lg font-semibold"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-900 text-sm font-bold text-white">
            D
          </span>
          Ditta
        </Link>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-semibold">Ingresar</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Acceso para administradores de tienda y para el equipo de Ditta.
          </p>
          <LoginForm
            showDemoCredentials={process.env.NODE_ENV !== "production"}
          />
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
