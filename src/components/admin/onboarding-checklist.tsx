import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import type { OnboardingProgress, OnboardingStep } from "@/lib/onboarding";

/** Checklist de primeros pasos. Solo se muestra mientras falte completarlo. */
export function OnboardingChecklist({
  steps,
  progress,
}: {
  steps: OnboardingStep[];
  progress: OnboardingProgress;
}) {
  return (
    <section className="card mb-5 p-5" aria-label="Primeros pasos">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Primeros pasos</h2>
          <p className="text-sm text-neutral-600">
            Completá esta guía para dejar tu tienda lista para vender.
          </p>
        </div>
        <span className="text-sm font-medium text-neutral-700">
          {progress.done} de {progress.total}
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-neutral-100">
        <div
          className="h-full rounded-full bg-neutral-900 transition-all"
          style={{ width: `${progress.percent}%` }}
        />
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {steps.map((step) => (
          <li key={step.id}>
            <Link
              href={step.href}
              className="flex h-full items-start gap-3 rounded-xl border border-neutral-200 p-3 transition hover:border-neutral-300 hover:bg-neutral-50"
            >
              {step.done ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-neutral-300" />
              )}
              <span className="min-w-0 flex-1">
                <span
                  className={
                    step.done
                      ? "block text-sm font-medium text-neutral-500 line-through"
                      : "block text-sm font-medium text-neutral-900"
                  }
                >
                  {step.title}
                </span>
                <span className="mt-0.5 block text-xs text-neutral-500">
                  {step.description}
                </span>
              </span>
              {!step.done ? (
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
