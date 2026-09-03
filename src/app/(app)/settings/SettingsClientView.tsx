"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { User, Sun, Moon, Type, ShieldCheck, CalendarDays, Loader2, Save } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";

interface SettingsClientProps {
  initialProfile: Profile;
  email: string;
  userId: string;
}

export function SettingsClientView({ initialProfile, email, userId }: SettingsClientProps) {
  const supabase = createClient();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [fullName, setFullName] = useState(initialProfile.full_name || "");
  const [fontSize, setFontSize] = useState<"normal" | "large">("normal");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Initialize font size from localStorage
  useEffect(() => {
    const savedSize = localStorage.getItem("agrivision-font-size");
    if (savedSize === "large") {
      setFontSize("large");
    } else {
      setFontSize("normal");
    }
  }, []);

  const handleFontSizeChange = (size: "normal" | "large") => {
    setFontSize(size);
    localStorage.setItem("agrivision-font-size", size);
    if (size === "large") {
      document.documentElement.classList.add("font-size-large");
      toast.success("Font size set to Large (High Legibility)");
    } else {
      document.documentElement.classList.remove("font-size-large");
      toast.success("Font size set to Normal Size");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Pangalan (Full Name) is required.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName.trim() })
        .eq("id", userId);

      if (error) throw error;
      toast.success("Profile saved successfully!");
    } catch (err: any) {
      console.error("Error saving profile:", err);
      toast.error(`Failed to update profile: ${err.message}`);
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ACCOUNT PROFILE SECTION */}
      <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden p-6 space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400 font-bold">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Account Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage your personal system name and credentials
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              placeholder="E.g. Juan Dela Cruz"
            />
          </div>

          {/* Email Address */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Email Address (Read-Only)
            </label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full h-11 px-3.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 cursor-not-allowed"
            />
          </div>

          {/* User Role */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Role / Access Level
            </label>
            <div className="flex h-11 items-center gap-2 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-semibold text-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span className="uppercase">{initialProfile.role.replace("_", " ")}</span>
            </div>
          </div>

          {/* Member Since */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Created At
            </label>
            <div className="flex h-11 items-center gap-2 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-semibold text-sm">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <span>{initialProfile.created_at ? new Date(initialProfile.created_at).toLocaleDateString() : "N/A"}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 dark:border-slate-800 pt-4">
          <button
            type="submit"
            disabled={isSavingProfile}
            className="h-11 px-6 rounded-xl bg-[#009A44] hover:bg-emerald-700 text-white text-sm font-bold transition-colors shadow-sm flex items-center gap-2 uppercase tracking-wider disabled:opacity-50"
          >
            {isSavingProfile ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Profile
              </>
            )}
          </button>
        </div>
      </form>

      {/* DISPLAY AND CUSTOMIZATION SECTION */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden p-6 space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400 font-bold">
            <Type className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Display & Accessibility
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure system theme and custom font scaling sizes
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Dark Mode Theme */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Select Theme (Matingkad o Madilim)
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(["light", "dark", "system"] as const).map((t) => {
                const isActive = theme === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTheme(t)}
                    className={`flex flex-col items-center justify-center py-4 rounded-xl border font-bold text-sm transition-all capitalize ${isActive
                      ? "border-[#009A44] bg-emerald-50/50 dark:bg-emerald-950/30 ring-1 ring-[#009A44] text-[#009A44] dark:text-emerald-400"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                  >
                    {t === "light" && <Sun className="h-5 w-5 mb-1.5" />}
                    {t === "dark" && <Moon className="h-5 w-5 mb-1.5" />}
                    {t === "system" && <ShieldCheck className="h-5 w-5 mb-1.5" />}
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Customization */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Font Size Preference (Laki ng Letra para sa Lahat ng Device)
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Select your preferred text size. This setting automatically applies across all pages on mobile, tablet, and laptop devices.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleFontSizeChange("normal")}
                className={`flex flex-col items-center justify-center py-4 rounded-xl border font-bold text-sm transition-all ${fontSize === "normal"
                  ? "border-[#009A44] bg-emerald-50/50 dark:bg-emerald-950/30 ring-1 ring-[#009A44] text-[#009A44] dark:text-emerald-400"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
              >
                <span className="text-sm font-semibold mb-1">A</span>
                Normal Font (Standard)
              </button>
              <button
                type="button"
                onClick={() => handleFontSizeChange("large")}
                className={`flex flex-col items-center justify-center py-4 rounded-xl border font-bold text-sm transition-all ${fontSize === "large"
                  ? "border-[#009A44] bg-emerald-50/50 dark:bg-emerald-950/30 ring-1 ring-[#009A44] text-[#009A44] dark:text-emerald-400"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
              >
                <span className="text-lg font-bold mb-1">A</span>
                Large Font (High Legibility)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
