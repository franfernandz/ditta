import { notFound } from "next/navigation";
import { MapPin, MessageCircle, Phone, Store as StoreIcon } from "lucide-react";
import { getStoreBySlug, listProducts } from "@/lib/data/db";
import { fetchInstagramFeed } from "@/lib/instagram";
import { initials } from "@/lib/utils";
import { ProductCard } from "@/components/store/product-card";
import { InstagramFeed } from "@/components/store/instagram-feed";

export const dynamic = "force-dynamic";

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) notFound();

  const [products, instagramPosts] = await Promise.all([
    listProducts(store.id),
    fetchInstagramFeed(store.instagramToken),
  ]);

  const whatsappHref = store.whatsapp
    ? `https://wa.me/${store.whatsapp.replace(/[^\d]/g, "")}`
    : null;

  return (
    <main>
      <section className="theme-secondary border-b border-neutral-200">
        <div className="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:py-14">
          {store.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={store.photoUrl}
              alt={store.name}
              className="h-24 w-24 rounded-3xl object-cover shadow-sm sm:h-28 sm:w-28"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/70 text-2xl font-semibold text-neutral-700 shadow-sm sm:h-28 sm:w-28">
              {initials(store.name) || <StoreIcon className="h-8 w-8" />}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              {store.name}
            </h1>
            <p className="mt-2 max-w-2xl text-neutral-700">{store.profile}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-neutral-700">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {store.address}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4" />
                {store.contact}
              </span>
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 font-medium text-neutral-800 hover:bg-white"
                >
                  <MessageCircle className="h-4 w-4" />
                  Escribir por WhatsApp
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section id="catalogo" className="container-page py-12">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-heading text-2xl font-semibold">Catálogo</h2>
            <p className="mt-1 text-sm text-neutral-600">
              {products.length === 0
                ? "Todavía no hay productos publicados."
                : `${products.length} ${products.length === 1 ? "producto o servicio" : "productos y servicios"} disponibles.`}
            </p>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-neutral-300 px-6 py-14 text-center">
            <StoreIcon className="mx-auto h-10 w-10 text-neutral-300" />
            <h3 className="mt-3 text-lg font-semibold">Catálogo vacío</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-neutral-600">
              Esta tienda todavía no publicó productos. Escribinos y te contamos
              qué va a estar disponible.
            </p>
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-5"
              >
                <MessageCircle className="h-4 w-4" />
                Consultar por WhatsApp
              </a>
            ) : null}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                storeSlug={store.slug}
              />
            ))}
          </div>
        )}
      </section>

      <InstagramFeed
        posts={instagramPosts}
        configured={Boolean(store.instagramToken)}
      />
    </main>
  );
}
