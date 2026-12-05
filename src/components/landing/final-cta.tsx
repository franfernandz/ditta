import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Parallax } from "./parallax";

export function FinalCta() {
  return (
    <section
      id="crear"
      className="relative scroll-mt-24 overflow-hidden bg-neutral-950 py-20 text-white"
    >
      <Parallax
        speed={0.22}
        className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 opacity-40"
      >
        <div className="h-full w-full rounded-full bg-gradient-to-br from-pink-400 via-fuchsia-400 to-sky-400 blur-3xl" />
      </Parallax>

      <div className="container-page relative text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-neutral-300">
          <Sparkles className="h-3.5 w-3.5" />
          Tu tienda, lista para vender
        </span>
        <h2 className="mx-auto mt-5 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
          Creá tu tienda en Ditta y empezá a vender hoy.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-neutral-300">
          Catálogo, turnos, cobros y un asistente que te ayuda a administrar
          todo. Sin comisiones por venta.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-100"
          >
            Registrarme en Ditta
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Ver tienda demo
          </Link>
        </div>
        <p className="mt-4 text-xs text-neutral-400">
          Período de prueba de 3 productos y 5 ventas. Sin tarjeta.
        </p>
      </div>
    </section>
  );
}
