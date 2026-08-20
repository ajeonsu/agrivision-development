"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      className={
        className ??
        "mt-3 flex items-center gap-2 text-xs font-medium text-emerald-200 underline-offset-2 hover:underline"
      }
    >
      <LogOut className="h-3.5 w-3.5 shrink-0" />
      Sign out
    </button>
  );
}
