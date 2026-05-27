export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { SupabaseSetup } from "@/components/SupabaseSetup";
import { getSessionProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return <SupabaseSetup />;
  }

  const session = await getSessionProfile();
  if (!session) redirect("/login");

  return (
    <AppShell role={session.profile.role} fullName={session.profile.full_name}>
      {children}
    </AppShell>
  );
}
