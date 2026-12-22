"use client";

import { useEffect, useState } from "react";

export function useWorkspaceSession() {
  const [workspace, setWorkspace] = useState({
    status: "checking",
    error: "",
    supabase: null,
    user: null,
  });

  useEffect(() => {
    let active = true;
    const handleSession = (event) => {
      if (!active) return;
      if (event.detail.error) {
        setWorkspace({
          status: "error",
          error: event.detail.error,
          supabase: null,
          user: null,
        });
      } else if (event.detail.authenticated) {
        setWorkspace({
          status: "ready",
          error: "",
          supabase: event.detail.supabase,
          user: event.detail.user,
        });
      }
    };
    window.addEventListener("fieldcraft-session", handleSession);
    const gateScript = document.createElement("script");
    gateScript.src = "/studio-gate.js";
    gateScript.onerror = () => {
      if (!active) return;
      setWorkspace({
        status: "error",
        error: "Could not load the Supabase session check. Refresh the page to try again.",
        supabase: null,
        user: null,
      });
    };
    document.body.append(gateScript);
    return () => {
      active = false;
      window.removeEventListener("fieldcraft-session", handleSession);
    };
  }, []);

  return workspace;
}

export function WorkspaceGate({ children, workspace }) {
  if (workspace.status === "ready") return children;

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="workspace-gate-title">
        <a className="brand auth-brand" href="/dashboard" aria-label="Fieldcraft dashboard">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>FIELDCRAFT<span className="brand-sub">TABLETOP TERRAIN STUDIO</span></span>
        </a>
        <h1 id="workspace-gate-title">{workspace.status === "error" ? "Workspace unavailable" : "Checking your session…"}</h1>
        {workspace.error
          ? <p className="auth-status error" role="alert">{workspace.error}</p>
          : <p className="auth-status" role="status">Verifying your Supabase account.</p>}
        {workspace.status === "error" && <a className="auth-link" href="/login">Return to sign in</a>}
      </section>
    </main>
  );
}

export async function getSignedMap(supabase, id) {
  const { data: map, error } = await supabase
    .from("terrain_maps")
    .select("id, title, image_path, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!map) return null;

  const { data: image, error: imageError } = await supabase
    .storage.from("fieldcraft-maps").createSignedUrl(map.image_path, 3600);
  if (imageError) throw imageError;
  return { ...map, image: image.signedUrl };
}

export async function getSignedMaps(supabase) {
  const maps = [];
  const batchSize = 500;

  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase
      .from("terrain_maps")
      .select("id, title, image_path, created_at")
      .order("created_at", { ascending: false })
      .range(offset, offset + batchSize - 1);
    if (error) throw error;

    const batch = await Promise.all(data.map(async (map) => {
      const { data: image, error: imageError } = await supabase
        .storage.from("fieldcraft-maps").createSignedUrl(map.image_path, 3600);
      if (imageError) throw imageError;
      return { ...map, image: image.signedUrl };
    }));
    maps.push(...batch);
    if (data.length < batchSize) return maps;
  }
}
