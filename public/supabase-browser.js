export async function connectFieldcraftSupabase() {
  const config = document.documentElement.dataset;
  const url = typeof config.supabaseUrl === "string" ? config.supabaseUrl.trim().replace(/\/+$/, "") : "";
  const publishableKey = typeof config.supabasePublishableKey === "string" ? config.supabasePublishableKey.trim() : "";

  if (!url || !publishableKey) {
    throw new Error(`Supabase client configuration status: NEXT_PUBLIC_SUPABASE_URL: ${url ? "set" : "not set"}; NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ${publishableKey ? "set" : "not set"}.`);
  }
  if (!publishableKey.startsWith("sb_publishable_")) {
    throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must contain a Supabase publishable key.");
  }

  let projectUrl;
  try {
    projectUrl = new URL(url);
  } catch {
    throw new Error("The Supabase Project URL is invalid. Check NEXT_PUBLIC_SUPABASE_URL in Vercel.");
  }
  const localHost = ["localhost", "127.0.0.1"].includes(projectUrl.hostname);
  if ((projectUrl.protocol !== "https:" && !(localHost && projectUrl.protocol === "http:")) || projectUrl.pathname !== "/" || projectUrl.search || projectUrl.hash) {
    throw new Error("The Supabase Project URL must be an HTTPS project URL. Check NEXT_PUBLIC_SUPABASE_URL in Vercel.");
  }

  let settingsResponse;
  try {
    settingsResponse = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: publishableKey },
      cache: "no-store",
    });
  } catch {
    throw new Error("Could not reach Supabase. Check the project URL and network connection.");
  }
  if (settingsResponse.status === 401 || settingsResponse.status === 403) {
    throw new Error("Supabase rejected the project URL or publishable key. Check the Vercel environment variables.");
  }
  if (!settingsResponse.ok) {
    throw new Error(`Supabase returned HTTP ${settingsResponse.status}. Check the project URL and project status.`);
  }

  let createClient;
  try {
    ({ createClient } = await import("https://esm.sh/@supabase/supabase-js@2"));
  } catch {
    throw new Error("Could not load the Supabase client. Check your network connection.");
  }
  return createClient(url, publishableKey);
}
