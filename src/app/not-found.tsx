import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-900 text-lg font-semibold text-white">
          D
        </div>
        <h1 className="mt-4 text-xl font-semibold">No encontramos esta página</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Puede que la tienda o el producto ya no existan o no estén publicados.
        </p>
        <Link href="/" className="btn-ghost mt-5">
          Volver a Ditta
        </Link>
      </div>
    </main>
  );
}
