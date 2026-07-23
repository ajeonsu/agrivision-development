import { Suspense } from "react";
import { SignupForm } from "@/components/SignupForm";
import { SupabaseSetup } from "@/components/SupabaseSetup";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function SignupPage() {
  if (!isSupabaseConfigured()) {
    return <SupabaseSetup />;
  }

  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
