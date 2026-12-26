import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/supabase-env";

/**
 * Runs in the proxy for /admin: refreshes the Supabase session cookie so server components
 * see a valid user. Access control itself happens in the admin layout (requireAdmin).
 */
export async function refreshAdminSession(request: NextRequest) {
  const { url, publicKey } = supabaseEnv;
  let response = NextResponse.next({ request });
  if (!url || !publicKey) return response;
  const supabase = createServerClient(url, publicKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies) {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}
