import { redirect } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageUsers } from "@/lib/auth/roles";
import { registerUser } from "@/lib/actions/records";
import { buttonPrimary, cardClass, inputClass, labelClass } from "@/components/ui/classes";

export default async function UsersPage() {
  const session = await getSessionProfile();
  if (!session || !canManageUsers(session.profile.role)) {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div>
      <PageHeader
        title="User management"
        description="Create accounts and assign roles (Super Admin, Staff, Business Management)."
      />
      <form action={registerUser} className={`${cardClass} mb-8 grid gap-4 md:grid-cols-2`}>
        <div>
          <label className={labelClass}>Full name</label>
          <input name="full_name" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Email</label>
          <input name="email" type="email" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Password</label>
          <input name="password" type="password" minLength={8} required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Role</label>
          <select name="role" className={inputClass} required>
            <option value="staff">Staff</option>
            <option value="business_management">Business Management</option>
            <option value="super_admin">Owner / Super Admin</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <button type="submit" className={buttonPrimary}>
            Create user
          </button>
        </div>
      </form>
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {(profiles ?? []).map((row) => (
              <tr key={row.id} className="border-b border-stone-100">
                <td className="px-4 py-3">{row.full_name}</td>
                <td className="px-4 py-3">{row.role}</td>
                <td className="px-4 py-3">{row.created_at?.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
