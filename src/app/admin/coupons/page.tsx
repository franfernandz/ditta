import { requireStore } from "@/lib/session";
import { listCoupons, listProducts } from "@/lib/data/db";
import { CouponManager } from "@/components/admin/coupon-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cupones" };

export default async function AdminCouponsPage() {
  const session = await requireStore();
  const [coupons, products] = await Promise.all([
    listCoupons(session.storeId),
    listProducts(session.storeId, true),
  ]);

  const productNames = Object.fromEntries(
    products.map((product) => [product.id, product.name]),
  );

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Cupones</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Los cupones se crean desde Ditta. Podés definir código, descuento
          porcentual o monto fijo, alcance, vencimiento, límite de usos y uso
          único. Acá podés revisarlos, activarlos y desactivarlos.
        </p>
      </div>

      <CouponManager coupons={coupons} productNames={productNames} />
    </div>
  );
}
