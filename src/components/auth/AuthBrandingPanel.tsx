import { Wheat } from "lucide-react";

const highlights = [
  { value: "100%", label: "Cloud-Based" },
  { value: "Real", label: "Time Data" },
  { value: "Data", label: "Driven" },
];

export function AuthBrandingPanel() {
  return (
    <div className="relative flex min-h-[280px] flex-col justify-between bg-green-600 px-8 py-10 text-white lg:min-h-screen lg:w-1/2 lg:px-14 lg:py-12">
      <div className="flex flex-1 flex-col items-center justify-center text-center lg:items-start lg:text-left">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
          <Wheat className="h-8 w-8 text-white" strokeWidth={2} />
        </div>
        <h1 className="text-4xl font-bold tracking-tight lg:text-5xl">AgriVision</h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-green-50 lg:text-base">
          Cloud-Based Data-Driven Operations Management &amp; Analytics System
        </p>
        <p className="mt-1 text-sm text-green-100/90">for Palay Trading</p>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-3 lg:gap-4">
        {highlights.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-4 text-center backdrop-blur-sm"
          >
            <p className="text-lg font-bold lg:text-xl">{item.value}</p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-green-50/90 lg:text-xs">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
