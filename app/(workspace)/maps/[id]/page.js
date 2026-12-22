"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getSignedMap, useWorkspaceSession, WorkspaceGate } from "../../workspace-session";
import WorkspaceHeader from "../../workspace-header";

function MapDetail({ supabase, user, id }) {
  const [map, setMap] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getSignedMap(supabase, id).then((result) => {
      if (!active) return;
      setMap(result);
      setStatus(result ? "ready" : "missing");
    }).catch((loadError) => {
      if (!active) return;
      setError(loadError.message || "Could not load this map.");
      setStatus("error");
    });
    return () => { active = false; };
  }, [id, supabase]);

  return (
    <div className="app-shell">
      <WorkspaceHeader supabase={supabase} user={user} />
      <main className="map-detail">
        <Link className="back-link" href="/dashboard">← All maps</Link>
        {status === "loading" && <p className="workspace-message" role="status">Loading map…</p>}
        {status === "error" && <p className="workspace-message error" role="alert">{error}</p>}
        {status === "missing" && (
          <section className="dashboard-empty">
            <h1>Map not found</h1>
            <p>This map may have been deleted or is not in your collection.</p>
            <Link className="button secondary" href="/dashboard">Return to your maps</Link>
          </section>
        )}
        {status === "ready" && map && (
          <>
            <div className="map-detail-heading">
              <div><div className="eyebrow">YOUR TERRAIN MAP</div><h1>{map.title}</h1></div>
              <time dateTime={map.created_at}>{new Date(map.created_at).toLocaleDateString()}</time>
            </div>
            <img className="map-detail-image" src={map.image} alt={`Terrain map: ${map.title}`} />
          </>
        )}
      </main>
    </div>
  );
}

export default function MapPage() {
  const { id } = useParams();
  const workspace = useWorkspaceSession();
  return (
    <WorkspaceGate workspace={workspace}>
      <MapDetail supabase={workspace.supabase} user={workspace.user} id={id} />
    </WorkspaceGate>
  );
}
