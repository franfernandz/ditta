"use client";

import Link from "next/link";
import { useState } from "react";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setResetUrl(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        resetUrl?: string;
      };

      if (!response.ok || !data.ok) {
        setError(data.error ?? "No pudimos procesar la solicitud.");
        return;
      }

      setMessage(
        data.message ??
          "Si el email está registrado, te enviamos un enlace para restablecer la contraseña.",
      );
      setResetUrl(data.resetUrl ?? null);
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          className="input"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="tu@email.com"
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      {message ? (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          <p>{message}</p>
          {resetUrl ? (
            <p className="mt-2">
              Enlace de desarrollo:{" "}
              <a href={resetUrl} className="font-medium underline">
                restablecer contraseña
              </a>
            </p>
          ) : null}
        </div>
      ) : null}

      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? "Enviando…" : "Enviar enlace"}
      </button>

      <p className="text-center text-sm text-neutral-600">
        <Link
          href="/login"
          className="font-medium text-neutral-900 underline"
        >
          Volver a ingresar
        </Link>
      </p>
    </form>
  );
}
