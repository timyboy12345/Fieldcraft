"use client";

import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const config = document.documentElement.dataset;
  const url = config.supabaseUrl?.trim();
  const publishableKey = config.supabasePublishableKey?.trim();

  if (!url || !publishableKey) {
    throw new Error("Supabase URL and publishable key are required.");
  }

  return createBrowserClient(url, publishableKey);
}
