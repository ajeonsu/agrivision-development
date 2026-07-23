import { PageTitle } from "@/components/PageTitle";
import { IntelligenceView } from "@/components/intelligence/IntelligenceView";
import { createClient } from "@/lib/supabase/server";
import { getIntelligenceData } from "@/lib/intelligence/engine";
import { getBatchPassports } from "@/lib/intelligence/traceability";

export default async function IntelligencePage() {
  const supabase = await createClient();
  const [data, passports] = await Promise.all([
    getIntelligenceData(supabase),
    getBatchPassports(supabase, 8),
  ]);

  return (
    <div>
      <PageTitle
        title="Intelligence Hub"
        description="Decision support, smart alerts, batch health scoring, profit simulation, and farm-to-sale traceability — unique to AgriVision."
      />
      <IntelligenceView data={data} passports={passports} />
    </div>
  );
}
