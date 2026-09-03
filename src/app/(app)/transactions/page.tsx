import { redirect } from "next/navigation";
/** /transactions is a legacy route. All procurement records are now at /procurement. */
export default function TransactionsPage() {
  redirect("/procurement?tab=transactions");
}
