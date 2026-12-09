import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card max-w-md p-8 text-center">
        <BrandMark size="lg" className="mx-auto" />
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
