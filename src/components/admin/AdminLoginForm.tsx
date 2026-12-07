"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function AdminLoginForm({ localPreviewMode }: { localPreviewMode: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = React.useState(localPreviewMode ? "owner@chichilicious.local" : "");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/local-login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }

      const safeNext =
        /^\/admin(\/[a-zA-Z0-9/_-]*)?$/.test(nextPath) &&
        !nextPath.includes("//") &&
        !nextPath.includes("..")
          ? nextPath
          : "/admin";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="login-email" className="block text-sm font-medium text-ink">
          Admin Email
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-base text-ink"
        />
      </div>

      <div>
        <label htmlFor="login-password" className="block text-sm font-medium text-ink">
          Password
        </label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 min-h-11 w-full rounded-lg border border-ink/28 bg-cream-elevated px-3.5 text-base text-ink"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-surface p-3.5 text-sm text-danger"
        >
          {error}
        </div>
      ) : null}

      <Button type="submit" disabled={loading} size="lg" className="w-full">
        {loading ? "Signing in..." : "Sign In to Admin Dashboard"}
      </Button>

      {localPreviewMode ? (
        <p className="rounded-lg border border-ink/14 bg-cream p-3.5 text-xs leading-relaxed text-ink/78">
          <strong>Local Preview Mode:</strong> No <code>DATABASE_URL</code> is attached. Default
          local preview sign-in uses <code>owner@chichilicious.local</code> and{" "}
          <code>ChichiEditorial2026!</code> (or your <code>ADMIN_INITIAL_*</code> env vars).
        </p>
      ) : null}
    </form>
  );
}
