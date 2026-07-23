import type { ReactNode } from "react";
import { AuthBrandingPanel } from "@/components/auth/AuthBrandingPanel";

export function AuthFormShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <AuthBrandingPanel />
      <div className="flex flex-1 flex-col justify-center bg-white px-6 py-10 sm:px-10 lg:w-1/2 lg:px-16 xl:px-20">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
