import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { getAnalyticsPageData } from "@/lib/analytics/build";
import { AnalyticsPageView } from "@/components/analytics/AnalyticsPageView";

export default async function AnalyticsPage() {
  const session = await getSessionProfile();
  if (!session || session.profile.role === "staff") {
    redirect("/dashboard");
  }

  const year = new Date().getFullYear();
  const supabase = await createClient();
  const data = await getAnalyticsPageData(supabase, year);

  return <AnalyticsPageView data={data} />;
}
