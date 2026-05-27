import { createClient } from "@/lib/supabase/server";
import { getAnalyticsPageData } from "@/lib/analytics/build";
import { AnalyticsPageView } from "@/components/analytics/AnalyticsPageView";

export default async function AnalyticsPage() {
  const year = new Date().getFullYear();
  const supabase = await createClient();
  const data = await getAnalyticsPageData(supabase, year);

  return <AnalyticsPageView data={data} />;
}
