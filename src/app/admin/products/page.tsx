import { requireStore } from "@/lib/session";
import { listProducts } from "@/lib/data/db";
import { ProductManager } from "@/components/admin/product-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Catálogo" };

export default async function AdminProductsPage() {
  const session = await requireStore();
  const products = await listProducts(session.storeId, true);

  return <ProductManager products={products} />;
}
