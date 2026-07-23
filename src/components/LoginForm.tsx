"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthFormShell } from "@/components/auth/AuthFormShell";
import { ROLE_PRESETS, type RoleTab } from "@/components/auth/role-presets";
import { inputClass, labelClass, buttonPrimary } from "@/components/ui/classes";

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/dashboard";

  const [roleTab, setRoleTab] = useState<RoleTab>("owner");
  const [email, setEmail] = useState(ROLE_PRESETS.owner.email);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function selectRole(tab: RoleTab) {
    setRoleTab(tab);
    setEmail(ROLE_PRESETS[tab].email);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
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
      setError(body.error ?? "Login failed.");
      return;
    }
    // Full navigation so auth cookies apply in one round-trip (faster on Vercel).
    window.location.assign(redirect);
  }

  return (
    <AuthFormShell>
      <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
      <p className="mt-1 text-sm text-slate-500">Sign in to your account to continue</p>

      <div className="mt-6 grid grid-cols-2 gap-2">
        {(Object.keys(ROLE_PRESETS) as RoleTab[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => selectRole(key)}
            className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
              roleTab === key
                ? "border-green-600 bg-green-50 text-green-800"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
            }`}
          >
            {ROLE_PRESETS[key].label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-400">{ROLE_PRESETS[roleTab].hint}</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <label className={labelClass} htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="you@agrivision.com"
            autoComplete="email"
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="password">
            Password
          </label>
          <div className="relative mt-1">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              className={`${inputClass} pr-10`}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        ) : null}

        <button type="submit" disabled={loading} className={`${buttonPrimary} w-full py-3`}>
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-semibold text-green-700 hover:underline">
          Sign up
        </Link>
      </p>

      <p className="mt-6 text-center text-xs text-slate-400">
        Demo:{" "}
        <span className="text-slate-500">
          {ROLE_PRESETS[roleTab].email} · password{" "}
          <code className="rounded bg-slate-100 px-1">AgriVision2026!</code>
        </span>
      </p>
    </AuthFormShell>
  );
}
