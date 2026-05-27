"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthFormShell } from "@/components/auth/AuthFormShell";
import { inputClass, labelClass, buttonPrimary } from "@/components/ui/classes";

export function SignupForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitted(true);
  }

  return (
    <AuthFormShell>
      <h2 className="text-2xl font-bold text-slate-900">Create an account</h2>
      <p className="mt-1 text-sm text-slate-500">
        Request access to AgriVision for your organization
      </p>

      {submitted ? (
        <div className="mt-8 space-y-4 rounded-xl border border-green-200 bg-green-50 p-5 text-sm text-green-900">
          <p className="font-semibold">Request received</p>
          <p>
            New user accounts are created by an administrator. Share your details with your
            AgriVision admin, or sign in if you already have demo credentials from{" "}
            <code className="rounded bg-white/80 px-1">seed-users.sql</code>.
          </p>
          <Link href="/login" className={`${buttonPrimary} inline-flex w-full justify-center py-3`}>
            Back to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <div>
            <label className={labelClass} htmlFor="full_name">
              Full name
            </label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              required
              className={inputClass}
              placeholder="Juan Dela Cruz"
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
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
                minLength={8}
                className={`${inputClass} pr-10`}
                placeholder="Choose a password"
                autoComplete="new-password"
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

          <div>
            <label className={labelClass} htmlFor="role">
              Role requested
            </label>
            <select id="role" name="role" className={inputClass} defaultValue="staff">
              <option value="staff">Staff</option>
              <option value="business_management">Business management</option>
            </select>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}

          <button type="submit" className={`${buttonPrimary} w-full py-3`}>
            Sign Up
          </button>
        </form>
      )}

      {!submitted ? (
        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-green-700 hover:underline">
            Sign in
          </Link>
        </p>
      ) : null}
    </AuthFormShell>
  );
}
