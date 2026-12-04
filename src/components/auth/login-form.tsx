"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LoginForm({
  showDemoCredentials = false,
}: {
  showDemoCredentials?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json()) as {
        redirect?: string;
        error?: string;
      };

      if (!response.ok || !data.redirect) {
        setError(data.error ?? "No pudimos iniciar sesión.");
        return;
      }

      router.push(data.redirect);
      router.refresh();
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  function fill(emailValue: string, passwordValue: string) {
    setEmail(emailValue);
    setPassword(passwordValue);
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
      <div>
        <label htmlFor="password" className="label">
          Contraseña
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
        />
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? "Ingresando…" : "Ingresar"}
      </button>

      {showDemoCredentials ? (
        <div className="rounded-xl border border-dashed border-neutral-300 p-3 text-xs text-neutral-600">
          <p className="font-medium text-neutral-700">
            Accesos de demostración (solo desarrollo)
          </p>
          <button
            type="button"
            onClick={() => fill("demo@ditta.app", "ditta-store")}
            className="mt-1 block underline"
          >
            Tienda demo: demo@ditta.app / ditta-store
          </button>
          <button
            type="button"
            onClick={() => fill("admin@ditta.app", "ditta-admin")}
            className="mt-1 block underline"
          >
            Plataforma: admin@ditta.app / ditta-admin
          </button>
        </div>
      ) : null}
    </form>
  );
}
