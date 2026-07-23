import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid email or password format." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    const message =
      error.message === "Database error querying schema"
        ? "Auth user record is invalid. In Supabase SQL Editor, run supabase/fix-auth-login.sql (or re-run seed-users.sql), then try again. Also confirm .env.local uses the anon/public API key from Settings → API."
        : error.message;
    return NextResponse.json({ error: message }, { status: 401 });
  }

  return NextResponse.json({ user: data.user });
}
