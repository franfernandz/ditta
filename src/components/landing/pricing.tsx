"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import {
  DITTA_PRO_MONTHLY_CENTS,
  DITTA_PRO_YEARLY_CENTS,
  TRIAL_PRODUCT_LIMIT,
  TRIAL_SALES_LIMIT,
} from "@/lib/plan";
import { formatARS } from "@/lib/currency";
import { Parallax } from "./parallax";

const proFeatures = [
  "Productos y ventas sin límite",
  "Directorio público con mapa",
  "Asistente para administrar la tienda",
  "9 temas y catálogo ilimitado",
  "Turnos, cupones y transferencias",
  "Analítica de ventas y visitas",
];

const trialFeatures = [
  `Hasta ${TRIAL_PRODUCT_LIMIT} productos`,
  `Hasta ${TRIAL_SALES_LIMIT} ventas`,
  "Asistente y catálogo",
  "Checkout con Mercado Pago o transferencia",
];

export function Pricing() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const price =
    billing === "monthly" ? DITTA_PRO_MONTHLY_CENTS : DITTA_PRO_YEARLY_CENTS;
  const period = billing === "monthly" ? "por mes" : "por año";
  const yearlySaving = DITTA_PRO_MONTHLY_CENTS * 12 - DITTA_PRO_YEARLY_CENTS;

  return (
    <section id="precios" className="relative scroll-mt-24 overflow-hidden py-16 lg:py-24">
      <Parallax
        speed={0.12}
        className="pointer-events-none absolute -left-32 top-20 h-80 w-80 opacity-70"
      >
        <div className="h-full w-full rounded-full bg-gradient-to-br from-[#ddfff7] via-[#f887de]/30 to-[#f887de]/10 blur-3xl" />
      </Parallax>

      <div className="container-page relative">
        <div className="mx-auto max-w-2xl text-center">
          <span className="landing-kicker text-xs font-semibold uppercase tracking-[0.2em]">
            Precios
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--brand-ink)] sm:text-4xl">
            Empezá gratis, crecé con Ditta Pro
          </h2>
          <p className="mt-3 text-[var(--brand-ink-soft)]">
            Sin comisiones por venta. Elegí el plan que acompañe el momento de
            tu tienda.
          </p>

          <div className="mt-6 inline-flex rounded-full border border-[var(--brand-border)] bg-white p-1 text-sm shadow-sm">
            <button
              type="button"
              onClick={() => setBilling("monthly")}
              className={
                billing === "monthly"
                  ? "rounded-full bg-[var(--brand-primary)] px-4 py-2 font-semibold text-[var(--brand-ink)]"
                  : "rounded-full px-4 py-2 text-[var(--brand-ink-soft)] hover:text-[var(--brand-strong)]"
              }
            >
              Mensual
            </button>
            <button
              type="button"
              onClick={() => setBilling("yearly")}
              className={
                billing === "yearly"
                  ? "rounded-full bg-[var(--brand-primary)] px-4 py-2 font-semibold text-[var(--brand-ink)]"
                  : "rounded-full px-4 py-2 text-[var(--brand-ink-soft)] hover:text-[var(--brand-strong)]"
              }
            >
              Anual
              <span className="ml-1.5 rounded-full bg-[var(--brand-secondary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--brand-ink)]">
                ahorrás {formatARS(yearlySaving)}
              </span>
            </button>
          </div>
        </div>

        <p className="trial-accent mx-auto mt-6 max-w-2xl rounded-2xl px-4 py-3 text-center text-sm font-medium">
          <Sparkles className="mr-1.5 inline h-4 w-4 text-[var(--brand-strong)]" />
          Al registrarte arrancás con un período de prueba de{" "}
          <strong>{TRIAL_PRODUCT_LIMIT} productos</strong> y{" "}
          <strong>{TRIAL_SALES_LIMIT} ventas</strong>.
        </p>

        <div className="mx-auto mt-8 grid max-w-4xl gap-5 lg:grid-cols-2">
          <div className="brand-card flex flex-col p-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand-strong)]">
              Prueba
            </p>
            <p className="mt-3 text-4xl font-semibold tracking-tight text-[var(--brand-ink)]">
              Gratis
            </p>
            <p className="mt-1 text-sm text-[var(--brand-ink-soft)]">
              Para probar Ditta con tu catálogo inicial.
            </p>

            <ul className="mt-6 space-y-2 text-sm">
              {trialFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 text-[var(--brand-strong)]" />
                  {feature}
                </li>
              ))}
            </ul>

            <Link href="/register" className="btn-mint mt-6 w-full">
              Empezar gratis
            </Link>
          </div>

          <div className="relative flex flex-col overflow-hidden rounded-3xl border border-[var(--brand-ink)] bg-[var(--brand-ink)] p-6 text-white shadow-soft">
            <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gradient-to-br from-[#f887de]/60 to-[#ddfff7]/40 blur-2xl" />
            <div className="relative flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-[#e7cfe2]">
                  Ditta Pro
                </p>
                <p className="mt-3 flex items-baseline gap-2 text-4xl font-semibold tracking-tight">
                  {formatARS(price)}
                  <span className="text-sm font-normal text-[#e7cfe2]">
                    {period}
                  </span>
                </p>
              </div>
              <span className="rounded-full bg-[var(--brand-secondary)] px-2.5 py-1 text-xs font-medium text-[var(--brand-ink)]">
                Recomendado
              </span>
            </div>

            {billing === "yearly" ? (
              <p className="relative mt-2 text-xs text-[#ddfff7]">
                Equivale a {formatARS(Math.round(DITTA_PRO_YEARLY_CENTS / 12))} por
                mes. Ahorrás {formatARS(yearlySaving)} al año.
              </p>
            ) : (
              <p className="relative mt-2 text-xs text-[#e7cfe2]">
                Facturación mensual. Podés cancelar cuando quieras.
              </p>
            )}

            <ul className="relative mt-6 space-y-2 text-sm">
              {proFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 text-[var(--brand-primary)]" />
                  {feature}
                </li>
              ))}
            </ul>

            <Link href="/register" className="btn-brand relative mt-6 w-full">
              Crear mi tienda
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--brand-ink-soft)]">
          Precios en pesos argentinos. El período de prueba no requiere tarjeta.
          Ditta no cobra comisiones por venta.
        </p>
      </div>
    </section>
  );
}
