export function SupabaseSetup() {
  return (
    <div className="flex min-h-full items-center justify-center bg-stone-100 px-4 py-12">
      <div className="max-w-lg rounded-2xl border border-amber-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">
          AgriVision
        </p>
        <h1 className="mt-2 text-xl font-semibold text-stone-900">
          Supabase is not configured
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Next.js needs your Supabase project URL and anon key in{" "}
          <code className="rounded bg-stone-100 px-1">.env.local</code>. After
          you save the file, restart <code className="rounded bg-stone-100 px-1">npm run dev</code>.
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-stone-700">
          <li>
            Open{" "}
            <a
              className="font-medium text-emerald-800 underline"
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
            >
              Supabase Dashboard
            </a>{" "}
            → your project → <strong>Settings → API</strong>.
          </li>
          <li>
            Copy <strong>Project URL</strong> and{" "}
            <strong>anon public</strong> key.
          </li>
          <li>
            In <code className="rounded bg-stone-100 px-1">agrivision/.env.local</code>
            , set either:
            <pre className="mt-2 overflow-x-auto rounded-lg bg-stone-900 p-3 text-xs text-stone-100">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# or NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...`}
            </pre>
          </li>
          <li>
            Run <code className="rounded bg-stone-100 px-1">supabase/schema.sql</code>{" "}
            in the SQL Editor if you have not already.
          </li>
        </ol>
      </div>
    </div>
  );
}
