import { AppSidebar } from "@/components/AppSidebar";

export function AppShell({
  children,
  role,
  fullName,
}: {
  children: React.ReactNode;
  role: import("@/types/database").UserRole;
  fullName: string;
}) {
  return (
    <div className="flex min-h-screen w-full flex-nowrap">
      <AppSidebar role={role} fullName={fullName} />
      <main className="min-h-screen min-w-0 flex-1 overflow-y-auto bg-slate-100 p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
