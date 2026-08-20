import { redirect } from "next/navigation";

/**
 * /costs now redirects to /resources with the costs tab active.
 * Operational costs are merged into Resources & Costs for a unified UX.
 */
export default function CostsPage() {
  redirect("/resources?tab=costs");
}
