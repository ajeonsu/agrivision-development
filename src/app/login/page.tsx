import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { SupabaseSetup } from "@/components/SupabaseSetup";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function LoginPage() {
  if (!isSupabaseConfigured()) {
    return <SupabaseSetup />;
  }

  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
