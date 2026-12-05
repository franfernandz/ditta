import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { TRIAL_PRODUCT_LIMIT, TRIAL_SALES_LIMIT } from "@/lib/plan";
import { Parallax } from "./parallax";

export function FinalCta() {
  return (
    <section
      id="crear"
      className="relative scroll-mt-24 overflow-hidden bg-[var(--brand-ink)] py-20 text-white"
    >
      <Parallax
        speed={0.22}
        className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 opacity-50"
      >
        <div className="h-full w-full rounded-full bg-gradient-to-br from-[#f887de] via-[#f887de]/60 to-[#ddfff7] blur-3xl" />
      </Parallax>

      <div className="container-page relative text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[var(--brand-secondary)] px-3 py-1 text-xs font-medium text-[var(--brand-ink)]">
          <Sparkles className="h-3.5 w-3.5" />
          Tu tienda, lista para vender
        </span>
        <h2 className="mx-auto mt-5 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
          Creá tu tienda en Ditta y empezá a vender hoy.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-[#e7cfe2]">
          Catálogo, turnos, cobros y un asistente que te ayuda a administrar
          todo. Sin comisiones por venta.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/register" className="btn-brand">
            Registrarme en Ditta
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-secondary)]/50 px-6 py-3 text-sm font-semibold text-[var(--brand-secondary)] transition hover:bg-[var(--brand-secondary)] hover:text-[var(--brand-ink)]"
          >
            Ver tienda demo
          </Link>
        </div>
        <p className="mt-4 text-xs text-[#e7cfe2]">
          Período de prueba de {TRIAL_PRODUCT_LIMIT} productos y{" "}
          {TRIAL_SALES_LIMIT} ventas. Sin tarjeta.
        </p>
      </div>
    </section>
  );
}
