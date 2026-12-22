import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export async function proxy(request) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey?.startsWith("sb_publishable_")) return response;
  try {
    const projectUrl = new URL(url);
    const localHost = ["localhost", "127.0.0.1"].includes(projectUrl.hostname);
    if ((projectUrl.protocol !== "https:" && !(localHost && projectUrl.protocol === "http:")) || projectUrl.pathname !== "/" || projectUrl.search || projectUrl.hash) {
      return response;
    }
  } catch {
    return response;
  }

  const supabase = createServerClient(
    url,
    publishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { error } = await supabase.auth.getClaims();
  if (error) throw error;

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/maps/:path*", "/create/:path*", "/studio/:path*"],
};
