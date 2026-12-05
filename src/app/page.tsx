import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  MapPin,
  MessageCircle,
  Palette,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { THEMES, THEME_IDS } from "@/lib/themes";
import { listProducts, listStores } from "@/lib/data/db";
import { buildDirectoryItem, type StoreDirectoryItem } from "@/lib/store-directory";
import { AssistantTutorial } from "@/components/landing/assistant-tutorial";
import { FinalCta } from "@/components/landing/final-cta";
import { Parallax } from "@/components/landing/parallax";
import { Pricing } from "@/components/landing/pricing";
import { StoreDirectory } from "@/components/landing/store-directory";

export const dynamic = "force-dynamic";

async function loadDirectory(): Promise<StoreDirectoryItem[]> {
  const stores = (await listStores()).filter(
    (store) => store.status === "active",
  );

  return Promise.all(
    stores.map(async (store) =>
      buildDirectoryItem(store, await listProducts(store.id)),
    ),
  );
}

export default async function HomePage() {
  const directory = await loadDirectory();

  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/85 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-900 text-sm font-bold text-white">
              D
            </span>
            <span className="text-lg font-semibold tracking-tight">Ditta</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm sm:gap-2">
            <Link
              href="#buscar"
              className="hidden rounded-lg px-3 py-2 text-neutral-600 hover:text-neutral-900 md:block"
            >
              Buscar tiendas
            </Link>
            <Link
              href="#tutorial"
              className="hidden rounded-lg px-3 py-2 text-neutral-600 hover:text-neutral-900 md:block"
            >
              Cómo funciona
            </Link>
            <Link
              href="#precios"
              className="hidden rounded-lg px-3 py-2 text-neutral-600 hover:text-neutral-900 sm:block"
            >
              Precios
            </Link>
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-neutral-600 hover:text-neutral-900"
            >
              Ingresar
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-neutral-900 px-4 py-2 font-semibold text-white transition hover:bg-neutral-800"
            >
              Crear mi tienda
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative container-page grid gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
        <Parallax
          speed={0.1}
          className="pointer-events-none absolute -left-32 top-10 -z-10 h-80 w-80 opacity-70"
        >
          <div className="h-full w-full rounded-full bg-gradient-to-br from-amber-100 via-pink-100 to-transparent blur-3xl" />
        </Parallax>

        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-600">
            <Sparkles className="h-3.5 w-3.5" />
            Sin comisiones por venta
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Tu tienda online, lista para vender en minutos.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-neutral-600">
            Ditta le da a emprendedores, comercios y profesionales una tienda
            completa con catálogo, turnos, carrito y cobros en Mercado Pago.
            Administrala conversando con un asistente.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
            >
              Crear mi tienda
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#buscar"
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100"
            >
              <MapPin className="h-4 w-4" />
              Buscar tiendas
            </Link>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-neutral-500">Comisión de Ditta</dt>
              <dd className="mt-1 text-xl font-semibold">$0</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Temas</dt>
              <dd className="mt-1 text-xl font-semibold">9</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Checkout</dt>
              <dd className="mt-1 text-xl font-semibold">Mercado Pago</dd>
            </div>
          </dl>
        </div>

        <div className="relative">
          <Parallax
            speed={0.16}
            className="pointer-events-none absolute -inset-10 -z-10"
          >
            <div className="h-full w-full rounded-[2.5rem] bg-gradient-to-br from-pink-100 via-neutral-100 to-sky-100 blur-2xl" />
          </Parallax>
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-900 text-lg font-semibold text-white">
                DL
              </div>
              <div>
                <p className="font-semibold">Ditta Demo</p>
                <p className="text-sm text-neutral-500">Ditta/demo</p>
              </div>
              <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                Activa
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ["Taza artesanal", "$ 8.500"],
                ["Cuaderno A5", "$ 6.200"],
                ["Consultoría 1:1", "$ 15.000"],
                ["Clase de cerámica", "$ 12.000"],
              ].map(([name, price]) => (
                <div
                  key={name}
                  className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4"
                >
                  <div className="mb-3 h-16 rounded-xl bg-gradient-to-br from-pink-200 to-sky-200" />
                  <p className="text-sm font-medium">{name}</p>
                  <p className="text-sm text-neutral-500">{price}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-neutral-900 px-4 py-3 text-white">
              <span className="text-sm">Asistente Ditta</span>
              <span className="text-xs text-neutral-300">
                “Cambiar precio de Taza a 9.200”
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="border-y border-neutral-200 bg-white">
        <StoreDirectory items={directory} />
      </div>

      <section id="funciones" className="container-page scroll-mt-24 py-16">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Todo incluido
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            Lo que necesitás para vender, sin sumar herramientas
          </h2>
        </div>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Store,
              title: "Tienda completa desde el día uno",
              text: "Perfil, catálogo, contacto, WhatsApp y productos configurados desde el registro.",
            },
            {
              icon: MessageCircle,
              title: "Asistente en lugar de panel",
              text: "Creá productos, cambiá precios y stock o consultá ventas conversando.",
            },
            {
              icon: CalendarClock,
              title: "Turnos para servicios",
              text: "Activá el calendario por servicio y mostrá solo las franjas disponibles en GMT-3.",
            },
            {
              icon: ShieldCheck,
              title: "Cada tienda cobra en su cuenta",
              text: "El checkout usa la cuenta de Mercado Pago de cada tienda. Ditta no cobra comisiones.",
            },
            {
              icon: Palette,
              title: "9 combinaciones de tema",
              text: "Colores y tipografías curadas, aplicadas por tokens y siempre responsive.",
            },
            {
              icon: MapPin,
              title: "Directorio con mapa",
              text: "Tus clientes encuentran tiendas por categoría, producto, barrio y provincia.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-100">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-neutral-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <AssistantTutorial />

      <Pricing />

      <section className="container-page py-16">
        <h2 className="text-2xl font-semibold tracking-tight">
          Elegí la identidad de tu tienda
        </h2>
        <p className="mt-2 text-neutral-600">
          Nueve combinaciones de color y tipografía. Sin CSS personalizado.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {THEME_IDS.map((id) => {
            const theme = THEMES[id];
            return (
              <div
                key={id}
                className="overflow-hidden rounded-2xl border border-neutral-200 bg-white"
              >
                <div
                  className="h-20"
                  style={{
                    background: `linear-gradient(135deg, ${theme.colors[0]}, ${theme.colors[1]})`,
                  }}
                />
                <div className="p-3">
                  <p className="text-sm font-semibold">{theme.name}</p>
                  <p className="truncate text-xs text-neutral-500">
                    {theme.fonts.join(" · ")}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <FinalCta />

      <footer className="border-t border-neutral-200 bg-white">
        <div className="container-page flex flex-col gap-3 py-8 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Ditta. Precios en pesos argentinos.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="#buscar" className="hover:text-neutral-900">
              Buscar tiendas
            </Link>
            <Link href="#precios" className="hover:text-neutral-900">
              Precios
            </Link>
            <Link href="/register" className="hover:text-neutral-900">
              Crear mi tienda
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
