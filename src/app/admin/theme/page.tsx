import { redirect } from "next/navigation";
import { requireStore } from "@/lib/session";
import { getStoreById } from "@/lib/data/db";
import { ThemeSelector } from "@/components/admin/theme-selector";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tema" };

export default async function AdminThemePage() {
  const session = await requireStore();
  const store = await getStoreById(session.storeId);

  if (!store) redirect("/login");

  return <ThemeSelector currentThemeId={store.themeId} />;
}
