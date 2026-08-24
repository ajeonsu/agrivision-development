"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { Eye, EyeOff, ShieldCheck, BarChart3, Lock, ArrowRight, CheckCircle2 } from "lucide-react";
import { inputClass, labelClass } from "@/components/ui/classes";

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
    <div className="min-h-screen w-full bg-[#070e18] text-slate-100 flex flex-col font-sans selection:bg-[#009A44] selection:text-white">
      {/* Navbar Header */}
      <header className="w-full border-b border-slate-800/80 bg-[#0a1628]/90 backdrop-blur-md px-4 sm:px-8 py-3 flex items-center justify-between sticky top-0 z-30">
        <Link href="/login" className="flex items-center">
          <Image
            src="/agrivision-logo.png"
            alt="AgriVision"
            width={800}
            height={300}
            style={{ width: "135px", height: "auto" }}
            priority
          />
        </Link>
        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-400 bg-slate-900/80 px-3 py-1.5 rounded-full border border-slate-800">
          <span className="h-2 w-2 rounded-full bg-[#009A44] animate-pulse" />
          Internal System v1.0
        </div>
      </header>

      {/* Main Hero & Authentication Area */}
      <section className="relative w-full overflow-hidden bg-[#0a1628] py-10 sm:py-14 px-4 sm:px-6 lg:px-8 border-b border-slate-800/60">
        {/* Dynamic Background Grid and Atmospheric Glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage: `radial-gradient(#009A44 1px, transparent 1px)`,
              backgroundSize: '24px 24px'
            }}
          />
          <div className="absolute -top-24 -left-20 w-80 sm:w-96 h-80 sm:h-96 bg-[#009A44]/25 rounded-full blur-[120px]" />
          <div className="absolute -bottom-20 -right-20 w-64 sm:w-80 h-64 sm:h-80 bg-[#FFC700]/10 rounded-full blur-[100px]" />
        </div>

        <div className="relative max-w-5xl mx-auto flex flex-col items-center">
          {/* Header Title & Tagline */}
          <div className="text-center max-w-2xl mb-6 sm:mb-8 space-y-2">
            <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-[#FFC700] bg-[#FFC700]/10 px-3 py-1 rounded-full border border-[#FFC700]/20">
              Authorized Personnel Provisioning
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Palay Trading Operations Portal
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Submit your credentials to request authorized access to the AgriVision system.
            </p>
          </div>

          {/* Floating Authentication Card */}
          <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-2xl shadow-black/80 p-6 sm:p-8 border border-slate-100/20 relative z-10 backdrop-blur-xl">
            {/* Card Brand Header */}
            <div className="mb-6 text-center flex flex-col items-center">
              <Image
                src="/agrivision-logo.png"
                alt="AgriVision Logo"
                width={800}
                height={300}
                style={{ width: "150px", height: "auto" }}
                className="mb-3"
                priority
              />
              <h2 className="text-xl font-bold text-slate-900">Access Request Portal</h2>
              <p className="text-xs text-slate-500 mt-1">
                Provision a new internal operator account
              </p>
            </div>

            {submitted ? (
              <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 text-xs text-emerald-950">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="h-5 w-5 text-[#009A44]" />
                  <span>Request Received</span>
                </div>
                <p className="leading-relaxed text-slate-700">
                  New user accounts require administrator verification. Share your registration request with your AgriVision system administrator to obtain access clearance.
                </p>
                <Link
                  href="/login"
                  className="w-full mt-2 py-2.5 px-4 bg-gradient-to-r from-[#009A44] to-[#047857] text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  Return to Sign In
                </Link>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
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
                    Email address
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
                      className={`${inputClass} pr-11`}
                      placeholder="Choose a password"
                      autoComplete="new-password"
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
                  <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>
                ) : null}

                <button
                  type="submit"
                  className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-[#009A44] to-[#047857] hover:from-[#03833b] hover:to-[#036247] text-white font-bold text-sm rounded-xl shadow-lg shadow-[#009A44]/25 transition-all flex items-center justify-center gap-2 group active:scale-[0.99]"
                >
                  <span>Submit Access Request</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </form>
            )}

            {!submitted ? (
              <div className="mt-6 pt-4 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-500">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-[#009A44] hover:text-[#047857] hover:underline"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* System Features Architecture Section */}
      <section className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full">
        <div className="text-center mb-6">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#009A44]">
            System Architecture & Features
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="flex flex-col items-center text-center bg-[#0a1628]/60 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors">
            <div className="h-9 w-9 rounded-lg bg-[#009A44]/15 border border-[#009A44]/30 flex items-center justify-center text-emerald-400 mb-3">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-bold text-white mb-1">Role-Based Access</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Granular access control tailored specifically for Super Admin, Business Management, and Staff.
            </p>
          </div>

          <div className="flex flex-col items-center text-center bg-[#0a1628]/60 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors">
            <div className="h-9 w-9 rounded-lg bg-[#FFC700]/15 border border-[#FFC700]/30 flex items-center justify-center text-[#FFC700] mb-3">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-bold text-white mb-1">Live Palay Operations</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Real-time tracking of buying prices, wet vs. dry inventory weights, and drying facility logs.
            </p>
          </div>

          <div className="flex flex-col items-center text-center bg-[#0a1628]/60 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors">
            <div className="h-9 w-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-3">
              <Lock className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-bold text-white mb-1">Private Enterprise Portal</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Restricted to internal trading staff and owner accounts. Public registrations require approval.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070e18] py-4 px-6 text-center text-xs text-slate-500">
        © 2026 AgriVision Palay Trading System. All rights reserved.
      </footer>
    </div>
  );
}