import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { BrandMark } from "@/components/brand-mark";

export const metadata = { title: "Nueva contraseña" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = params.token?.trim() ?? "";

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
          <h1 className="text-xl font-semibold">Elegí una nueva contraseña</h1>
          {token ? (
            <>
              <p className="mt-1 text-sm text-neutral-600">
                El enlace vence a los 30 minutos y se puede usar una sola vez.
              </p>
              <ResetPasswordForm token={token} />
            </>
          ) : (
            <div className="mt-4 space-y-4">
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                El enlace no es válido o está incompleto.
              </p>
              <Link
                href="/forgot-password"
                className="btn-primary inline-flex w-full items-center justify-center"
              >
                Pedir un enlace nuevo
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
