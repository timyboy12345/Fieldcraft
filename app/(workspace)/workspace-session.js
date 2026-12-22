"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children, initialUser }) {
  const [workspace, setWorkspace] = useState({
    status: "checking",
    error: "",
    supabase: null,
    user: initialUser,
  });

  useEffect(() => {
    let active = true;
    let supabase;
    let subscription;

    try {
      supabase = createClient();
      window.FIELDCRAFT_SUPABASE_CLIENT = supabase;
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        if (!session) {
          window.location.replace("/login");
          return;
        }
        setWorkspace({
          status: "ready",
          error: "",
          supabase,
          user: session.user,
        });
      });
      subscription = data.subscription;
      setWorkspace((current) => ({
        ...current,
        status: "ready",
        supabase,
      }));
    } catch (error) {
      setWorkspace({
        status: "error",
        error: error.message || "Could not initialize Supabase.",
        supabase: null,
        user: null,
      });
    }

    return () => {
      active = false;
      subscription?.unsubscribe();
      if (window.FIELDCRAFT_SUPABASE_CLIENT === supabase) {
        delete window.FIELDCRAFT_SUPABASE_CLIENT;
      }
    };
  }, []);

  return <WorkspaceContext.Provider value={workspace}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspaceSession() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("Workspace session must be used inside WorkspaceProvider.");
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
        <h1 id="workspace-gate-title">{workspace.status === "error" ? "Workspace unavailable" : "Loading your workspace…"}</h1>
        {workspace.error
          ? <p className="auth-status error" role="alert">{workspace.error}</p>
          : <p className="auth-status" role="status">Connecting to your Supabase account.</p>}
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
