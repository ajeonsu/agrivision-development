import { PageTitle } from "@/components/PageTitle";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { createWorker } from "@/lib/actions/records";
import { buttonPrimary, labelClass } from "@/components/ui/classes";

export default async function WorkersPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const { data } = await supabase.from("workers").select("*").order("full_name");

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <PageTitle
        title="Worker Management"
        description="Manage labor assignments, team members, and worker directory."
      />
      {canEdit ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">Add New Worker</h2>
          <form action={createWorker} className="grid gap-4 md:grid-cols-3">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                name="full_name"
                required
                placeholder="e.g. Juan Dela Cruz"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className={labelClass}>Contact Number</label>
              <input
                name="contact"
                placeholder="09123456789"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className={labelClass}>Job Title / Role</label>
              <input
                name="job_title"
                placeholder="e.g. Dryer Operator, Laborer"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="md:col-span-3">
              <button type="submit" className={buttonPrimary}>
                Add Worker
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Name</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {(data ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    No workers registered yet.
                  </td>
                </tr>
              ) : (
                (data ?? []).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{row.full_name}</td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400">{row.contact ?? "—"}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-700 dark:text-slate-300">{row.job_title ?? "—"}</td>
                    <td className="px-4 py-3.5 text-center">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        row.is_active
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                      }`}>
                        {row.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
