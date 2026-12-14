import { NextResponse, type NextRequest } from "next/server";
import { supabaseAuth, supabaseServer } from "@/lib/admin/auth";

/** Supabase magic links land here: swap the one-time code for a session, then open the admin. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (supabaseAuth && code) {
    const { error } = await (await supabaseServer()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/admin", request.url));
  }
  return NextResponse.redirect(new URL("/admin/login?error=link", request.url));
}
