"use client";

import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Bot,
  CalendarClock,
  CreditCard,
  Sparkles,
  Store,
} from "lucide-react";
import { Parallax } from "./parallax";

const steps = [
  {
    icon: Store,
    title: "Creá tu tienda en minutos",
    text: "Elegí nombre, categoría, barrio y provincia. Tu tienda queda publicada al instante y aparece en el directorio de Ditta.",
    messages: [
      { from: "user", text: "Quiero abrir mi tienda de cerámica" },
      { from: "bot", text: "Listo. Creé tu tienda y publiqué tu primer producto. ¿Querés sumar una foto?" },
    ],
  },
  {
    icon: Bot,
    title: "Hablá con el asistente",
    text: "No tenés que aprender un panel: pedile lo que necesitás en lenguaje natural y el asistente lo ejecuta.",
    messages: [
      { from: "user", text: "Cambiá el precio de la taza a $9.200" },
      { from: "bot", text: "Hecho. La Taza artesanal ahora cuesta $ 9.200. ¿Querés que avise en el catálogo?" },
    ],
  },
  {
    icon: CalendarClock,
    title: "Sumá productos y turnos",
    text: "Productos, servicios, stock, disponibilidad semanal y feriados. El asistente arma el calendario por vos.",
    messages: [
      { from: "user", text: "Agregá una clase de cerámica los sábados" },
      { from: "bot", text: "Creé la Clase de cerámica con turnos de 90 minutos los sábados por la mañana." },
    ],
  },
  {
    icon: CreditCard,
    title: "Cobrá como quieras",
    text: "Mercado Pago en la cuenta de tu tienda o transferencia con alias y descuento. Ditta no cobra comisiones por venta.",
    messages: [
      { from: "user", text: "Quiero ofrecer 10% por transferencia" },
      { from: "bot", text: "Configuré el alias y el 10% de descuento. Tus clientes ya pueden elegir transferencia." },
    ],
  },
  {
    icon: BarChart3,
    title: "Medí y crecé",
    text: "Ventas, visitas y productos más pedidos en un resumen simple. El asistente te cuenta qué está funcionando.",
    messages: [
      { from: "user", text: "¿Cómo viene la semana?" },
      { from: "bot", text: "Esta semana tuviste 24 visitas y 5 ventas. La Taza artesanal fue el producto más pedido." },
    ],
  },
] as const;

export function AssistantTutorial() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const elements = stepRefs.current.filter(
      (element): element is HTMLDivElement => Boolean(element),
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const index = visible
          ? Number((visible.target as HTMLElement).dataset.step)
          : undefined;
        if (typeof index === "number" && !Number.isNaN(index)) {
          setActive(index);
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0.2, 0.5, 0.8] },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const step = steps[active];

  return (
    <section
      id="tutorial"
      className="relative scroll-mt-24 overflow-hidden border-y border-neutral-200 bg-white"
    >
      <Parallax
        speed={0.18}
        className="pointer-events-none absolute -right-24 top-10 h-72 w-72 opacity-60"
      >
        <div className="h-full w-full rounded-full bg-gradient-to-br from-pink-200 via-amber-100 to-sky-200 blur-3xl" />
      </Parallax>

      <div className="container-page relative py-16 lg:py-24">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Cómo funciona
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Ditta y su asistente, paso a paso
          </h2>
          <p className="mt-3 text-neutral-600">
            Una tienda completa sin pelear con configuraciones. Deslizá y mirá
            cómo el asistente resuelve cada tarea.
          </p>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-neutral-200 bg-neutral-950 p-4 text-white shadow-soft sm:p-6">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Asistente Ditta</p>
                  <p className="text-xs text-neutral-400">
                    {step.title}
                  </p>
                </div>
                <span className="ml-auto flex items-center gap-1 text-[10px] uppercase tracking-wide text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  En línea
                </span>
              </div>

              <div key={active} className="mt-4 space-y-3">
                {step.messages.map((message) => (
                  <div
                    key={message.text}
                    className={
                      message.from === "user"
                        ? "tutorial-bubble ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-white/10 px-3 py-2 text-sm"
                        : "tutorial-bubble max-w-[90%] rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-sm text-neutral-900"
                    }
                  >
                    {message.text}
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-neutral-400">
                <span>Escribí lo que querés hacer…</span>
                <span className="ml-auto flex items-center gap-1">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-white/60" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-white/60" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-white/60" />
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2">
              {steps.map((item, index) => (
                <span
                  key={item.title}
                  className={
                    index === active
                      ? "h-1.5 flex-1 rounded-full bg-neutral-900 transition-all"
                      : "h-1.5 flex-1 rounded-full bg-neutral-200 transition-all"
                  }
                />
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {steps.map((item, index) => {
              const Icon = item.icon;
              const isActive = index === active;
              return (
                <div
                  key={item.title}
                  data-step={index}
                  ref={(element) => {
                    stepRefs.current[index] = element;
                  }}
                  className={
                    isActive
                      ? "rounded-3xl border border-neutral-900/10 bg-neutral-50 p-5 shadow-sm transition"
                      : "rounded-3xl border border-transparent p-5 opacity-70 transition"
                  }
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={
                        isActive
                          ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-neutral-900 text-white"
                          : "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-neutral-200 text-neutral-700"
                      }
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                        Paso {index + 1}
                      </p>
                      <h3 className="mt-1 text-xl font-semibold tracking-tight">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-neutral-600">{item.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
