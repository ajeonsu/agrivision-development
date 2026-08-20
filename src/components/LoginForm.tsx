"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Eye, EyeOff, Leaf } from "lucide-react";
import { AuthFormShell } from "@/components/auth/AuthFormShell";
import { useToast } from "@/components/ui/Toast";
import { inputClass, labelClass, buttonPrimary } from "@/components/ui/classes";

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/dashboard";
  const { error: toastError } = useToast();

  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json();
      toastError(body.error ?? "Login failed. Please check your credentials.");
      return;
    }
    // Full navigation so auth cookies apply in one round-trip
    window.location.assign(redirect);
  }

  return (
    <AuthFormShell>
      {/* Logo mark — visible only on mobile (branding panel hidden) */}
      <div className="mb-6 flex items-center gap-2.5 lg:hidden">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Leaf className="h-5 w-5" strokeWidth={2.5} />
        </div>
        <div>
          <p className="text-base font-bold text-slate-900">AgriVision</p>
          <p className="text-xs text-slate-500">Palay Trading System</p>
        </div>
      </div>

      <h2 className="text-2xl font-bold tracking-tight text-slate-900">
        Welcome back
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Sign in to your AgriVision account
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div>
          <label className={labelClass} htmlFor="login-email">
            Email address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="you@example.com"
            autoComplete="email"
            autoFocus
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="login-password">
            Password
          </label>
          <div className="relative mt-1">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              className={`${inputClass} pr-11`}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`${buttonPrimary} w-full py-3 text-base`}
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Signing in…
            </span>
          ) : (
            "Sign In"
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
        >
          Request access
        </Link>
      </p>
    </AuthFormShell>
  );
}
