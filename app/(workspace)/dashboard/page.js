"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSignedMaps, useWorkspaceSession, WorkspaceGate } from "../workspace-session";
import WorkspaceHeader from "../workspace-header";

function Dashboard({ supabase, user }) {
  const [maps, setMaps] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMaps() {
      try {
        const results = await getSignedMaps(supabase);
        if (active) {
          setMaps(results);
          setStatus("ready");
        }
      } catch (loadError) {
        if (active) {
          setError(loadError.message || "Could not load your maps.");
          setStatus("error");
        }
      }
    }

    loadMaps();
    return () => { active = false; };
  }, [supabase]);

  return (
    <div className="app-shell">
      <WorkspaceHeader supabase={supabase} user={user} />
      <main className="dashboard">
        <div className="dashboard-heading">
          <div>
            <div className="eyebrow">YOUR PRIVATE COLLECTION</div>
            <h1>Your maps</h1>
            <p className="intro">Every map saved to your Fieldcraft account, together in one place.</p>
          </div>
          <Link className="button secondary" href="/create">Open terrain studio</Link>
        </div>
        {status === "loading" && <p className="workspace-message" role="status">Loading your maps…</p>}
        {status === "error" && <p className="workspace-message error" role="alert">{error}</p>}
        {status === "ready" && maps.length === 0 && (
          <section className="dashboard-empty">
            <span className="empty-icon" aria-hidden="true">✳</span>
            <h2>No maps yet</h2>
            <p>Create a terrain and save it to start your collection.</p>
            <Link className="button project-button" href="/create">Create your first map</Link>
          </section>
        )}
        {status === "ready" && maps.length > 0 && (
          <section className="map-grid" aria-label="Saved maps">
            {maps.map((map) => (
              <Link className="map-card" href={`/maps/${map.id}`} key={map.id}>
                <img src={map.image} alt="" />
                <div className="map-card-info">
                  <strong>{map.title}</strong>
                  <time dateTime={map.created_at}>{new Date(map.created_at).toLocaleDateString()}</time>
                </div>
              </Link>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

export default function DashboardPage() {
  const workspace = useWorkspaceSession();
  return (
    <WorkspaceGate workspace={workspace}>
      <Dashboard supabase={workspace.supabase} user={workspace.user} />
    </WorkspaceGate>
  );
}
