import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { getSupabasePublicEnv, isSupabaseConfigured } from "@/lib/supabase/env";

const protectedPrefixes = [
  "/dashboard",
  "/transactions",
  "/scheduling",
  "/procurement",
  "/drying",
  "/batches",
  "/costs",
  "/resources",
  "/workers",
  "/haul",
  "/sales",
  "/analytics",
  "/intelligence",
  "/reports",
  "/users",
  "/search",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isSupabaseConfigured()) {
    return NextResponse.next();
  }

  const response = await updateSession(request);

  const isProtected = protectedPrefixes.some((p) => pathname.startsWith(p));
  if (!isProtected) return response;

  const { url, anonKey } = getSupabasePublicEnv();
  const supabase = await import("@supabase/ssr").then(({ createServerClient }) =>
    createServerClient(url, anonKey, {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: () => {},
        },
      }
    )
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
