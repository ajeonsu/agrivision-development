import { Leaf, TrendingUp, Shield, BarChart3 } from "lucide-react";

const features = [
  {
    icon: TrendingUp,
    title: "Real-Time Analytics",
    desc: "Live KPIs, revenue trends and volume tracking",
  },
  {
    icon: Shield,
    title: "Secure & Role-Based",
    desc: "Supabase-powered auth with granular access control",
  },
  {
    icon: BarChart3,
    title: "Full Operations Suite",
    desc: "Buying, selling, drying, hauling & cost tracking",
  },
];

export function AuthBrandingPanel() {
  return (
    <div
      className="relative flex min-h-[300px] flex-col justify-between overflow-hidden lg:min-h-screen lg:w-1/2"
      style={{
        background:
          "linear-gradient(145deg, #064e3b 0%, #065f46 35%, #047857 65%, #059669 100%)",
      }}
    >
      {/* Decorative circles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #6ee7b7, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #34d399, transparent 70%)" }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-5"
          style={{ background: "radial-gradient(circle, #a7f3d0, transparent 70%)" }}
        />
        {/* Grid pattern */}
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.04]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-1 flex-col justify-center px-8 py-10 text-white lg:px-14 lg:py-16">
        {/* Logo */}
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur-sm">
            <Leaf className="h-6 w-6 text-white" strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight">AgriVision</p>
            <p className="text-xs font-medium text-emerald-200">Palay Trading System</p>
          </div>
        </div>

        {/* Headline */}
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white lg:text-4xl xl:text-5xl">
          Smarter Palay
          <br />
          <span className="text-emerald-300">Operations.</span>
        </h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-100/80 lg:text-base">
          Cloud-Based Data-Driven Operations Management &amp; Analytics System
          for Palay Trading businesses.
        </p>

        {/* Feature list */}
        <ul className="mt-10 space-y-4">
          {features.map(({ icon: Icon, title, desc }) => (
            <li key={title} className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Icon className="h-4 w-4 text-emerald-300" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{title}</p>
                <p className="text-xs text-emerald-200/80">{desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Footer badge */}
      <div className="relative z-10 shrink-0 border-t border-white/10 px-8 py-4 lg:px-14">
        <p className="text-xs font-medium text-emerald-300/70">
          © 2026 AgriVision
        </p>
      </div>
    </div>
  );
}
