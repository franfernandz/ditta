import { redirect } from "next/navigation";

/**
 * La ruta anterior /platform se conserva como redirección permanente.
 * El panel de plataforma vive en /tienda-admin desde CR-002.
 */
export default async function LegacyPlatformRedirect({
  params,
}: {
  params: Promise<{ rest?: string[] }>;
}) {
  const { rest } = await params;
  const suffix = rest && rest.length > 0 ? `/${rest.join("/")}` : "";
  redirect(`/tienda-admin${suffix}`);
}
