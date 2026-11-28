import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = { title: "Crear mi tienda" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.role === "store") redirect("/admin");
  if (session?.role === "platform") redirect("/tienda-admin");

  return (
    <main className="min-h-screen bg-neutral-100 px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-900 text-sm font-bold text-white">
            D
          </span>
          Ditta
        </Link>

        <div className="mt-6 card p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">
            Creá tu tienda
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Completá la configuración inicial. La tienda queda publicada y
            visible en su URL apenas termines el alta.
          </p>
          <RegisterForm />
        </div>

        <p className="mt-4 text-center text-sm text-neutral-600">
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-medium text-neutral-900 underline">
            Ingresar
          </Link>
        </p>
      </div>
    </main>
  );
}
