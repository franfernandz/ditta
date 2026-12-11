import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { BrandMark } from "@/components/brand-mark";

export const metadata = { title: "Recuperar contraseña" };

export default async function ForgotPasswordPage() {
  const session = await getSession();
  if (session?.role === "platform") redirect("/tienda-admin");
  if (session?.role === "store") redirect("/admin");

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
          <h1 className="text-xl font-semibold">Recuperar contraseña</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Ingresá el email de tu cuenta y te enviamos un enlace para elegir
            una nueva contraseña.
          </p>
          <ForgotPasswordForm />
        </div>
      </div>
    </main>
  );
}
