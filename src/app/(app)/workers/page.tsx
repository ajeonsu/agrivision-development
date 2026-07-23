import { PageHeader } from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { createWorker } from "@/lib/actions/records";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";

export default async function WorkersPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const { data } = await supabase.from("workers").select("*").order("full_name");

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <div>
      <PageHeader
        title="Workers"
        description="Manage labor assignments and worker records per operation."
      />
      {canEdit ? (
        <form action={createWorker} className={`${cardClass} mb-8 grid gap-4 md:grid-cols-3`}>
          <div>
            <label className={labelClass}>Full name</label>
            <input name="full_name" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Contact</label>
            <input name="contact" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Job title</label>
            <input name="job_title" className={inputClass} />
          </div>
          <div className="md:col-span-3">
            <button type="submit" className={buttonPrimary}>
              Add worker
            </button>
          </div>
        </form>
      ) : null}
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Active</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((row) => (
              <tr key={row.id} className="border-b border-stone-100">
                <td className="px-4 py-3">{row.full_name}</td>
                <td className="px-4 py-3">{row.contact ?? "—"}</td>
                <td className="px-4 py-3">{row.job_title ?? "—"}</td>
                <td className="px-4 py-3">{row.is_active ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
