"use client";

import { useRouter } from "next/navigation";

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
        "mt-3 text-xs font-medium text-emerald-200 underline-offset-2 hover:underline"
      }
    >
      Sign out
    </button>
  );
}
