export function getSupabaseAnonKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  );
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = getSupabaseAnonKey();

  if (!url || !key) return false;

  const placeholder =
    /YOUR_|your-project|your-anon-key/i.test(url) ||
    /YOUR_|your-anon-key/i.test(key);

  if (placeholder) return false;

  return true;
}

export function getSupabasePublicEnv(): { url: string; anonKey: string } {
  if (!isSupabaseConfigured()) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
    anonKey: getSupabaseAnonKey()!,
  };
}
