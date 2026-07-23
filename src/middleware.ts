import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/supabase/env";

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

  const { response, user } = await updateSession(request);

  const isProtected = protectedPrefixes.some((p) => pathname.startsWith(p));
  if (!isProtected) return response;

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    const redirect = NextResponse.redirect(loginUrl);
    response.cookies.getAll().forEach((c) => {
      redirect.cookies.set(c.name, c.value);
    });
    return redirect;
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Skip static assets and Next internals so navigations aren't delayed.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
