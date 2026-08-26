import { getSessionProfile } from "@/lib/auth/session";
import { SettingsClientView } from "./SettingsClientView";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function SettingsPage() {
  const session = await getSessionProfile();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          System Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
          Manage system theme, responsive font configurations, and your account profile.
        </p>
      </div>

      <SettingsClientView
        initialProfile={session.profile}
        email={session.email}
        userId={session.userId}
      />
    </div>
  );
}
