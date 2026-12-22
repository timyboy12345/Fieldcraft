"use client";

import { useEffect, useRef, useState } from "react";
import WorkspaceHeader from "../workspace-header";
import { useWorkspaceSession } from "../workspace-session";

export default function Studio() {
  const workspace = useWorkspaceSession();
  const [studioError, setStudioError] = useState("");
  const appScriptStarted = useRef(false);

  useEffect(() => {
    if (workspace.status !== "ready" || appScriptStarted.current) return;
    appScriptStarted.current = true;

    const appScript = document.createElement("script");
    appScript.src = "/app.js";
    appScript.onerror = () => setStudioError("Could not load the terrain studio. Refresh the page to try again.");
    document.body.append(appScript);
  }, [workspace.status]);

  if (workspace.status !== "ready" || studioError) {
    const error = workspace.error || studioError;
    return (
      <main className="auth-shell">
        <section className="auth-card" aria-labelledby="gate-title">
          <a className="brand auth-brand" href="/login" aria-label="Fieldcraft sign in">
            <span className="brand-mark" aria-hidden="true">✳</span>
            <span>FIELDCRAFT<span className="brand-sub">TABLETOP TERRAIN STUDIO</span></span>
          </a>
          <h1 id="gate-title">{error ? "Studio unavailable" : "Loading your studio…"}</h1>
          {error
            ? <p className="auth-status error" role="alert">{error}</p>
            : <p className="auth-status" role="status">Connecting to your Supabase account.</p>}
          {error && <a className="auth-link" href="/login">Return to sign in</a>}
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <WorkspaceHeader supabase={workspace.supabase} user={workspace.user} studio />

      <main className="workspace">
        <aside className="sidebar">
          <div className="eyebrow">YOUR BATTLEFIELD</div>
          <h1>Shape a world.</h1>
          <p className="intro">Describe the place your party is headed. Add an image to guide the layout.</p>

          <label className="field-label" htmlFor="prompt">TERRAIN DESCRIPTION</label>
          <textarea id="prompt" maxLength={240} placeholder="An ancient forest clearing with a winding stream and a ruined watchtower…" />
          <div className="prompt-hint"><span>Try “snowy mountain pass” or “lava cavern”</span><span id="char-count">0 / 240</span></div>

          <div className="section-heading">
            <span className="field-label">IMAGE REFERENCE</span>
            <span className="optional">OPTIONAL</span>
          </div>
          <div className="image-tools">
            <input className="image-upload" id="reference-image-input" type="file" accept="image/*" aria-label="Choose a reference image" />
            <button className="tool-button clear-image" id="clear-reference-image" type="button" disabled>Remove</button>
          </div>
          <div className="reference-image-wrap">
            <img id="reference-image-preview" alt="Selected terrain reference" hidden />
            <span className="image-placeholder" id="image-placeholder">Choose an image to guide your terrain</span>
          </div>

          <button className="generate-button" id="generate"><span>✦</span> Generate terrain <kbd>↵</kbd></button>
          <div className="privacy-note" id="privacy-note"><span aria-hidden="true">▣</span> Generated in your browser. Save maps to your private account.</div>

        </aside>

        <section className="stage" aria-label="Terrain preview">
          <div className="stage-heading">
            <div>
              <div className="eyebrow">MAP PREVIEW</div>
              <h2 id="map-title">Untitled terrain</h2>
            </div>
            <div className="stage-actions">
              <button className="button secondary" id="save-map" title="Save terrain on this laptop">♧ <span>Save</span></button>
              <button className="button secondary" id="download-map" title="Download a PNG image">↓ <span>Export PNG</span></button>
              <button className="button project-button" id="project-map" title="Show map full-screen on the projector">⛶ <span>Project</span></button>
            </div>
          </div>
          <div className="map-frame" id="map-frame">
            <canvas id="terrain" width="1200" height="800" aria-label="Generated terrain map" />
            <div className="empty-state" id="empty-state">
              <div className="empty-icon">✳</div>
              <strong>Your next adventure starts here</strong>
              <span>Describe a terrain and generate your first map.</span>
              <span className="empty-rule" />
              <span className="empty-tip">Forests · deserts · dungeons · coastlines · and more</span>
            </div>
            <div className="map-stamp"><span className="stamp-star">✳</span> FIELDCRAFT <span className="stamp-separator">/</span> TABLE MAP</div>
          </div>
          <div className="stage-footer">
            <span><span className="status-dot" /> <span id="map-status">Ready when you are</span></span>
            <button className="library-toggle" id="library-toggle">▤ &nbsp; Saved maps <span id="saved-count">0</span></button>
          </div>
          <section className="library" id="library" hidden>
            <div className="library-heading"><div><div className="eyebrow">LOCAL + CLOUD</div><h3>Your saved maps</h3></div><button id="close-library" className="close-button" aria-label="Close saved maps">×</button></div>
            <div className="saved-list" id="saved-list" />
            <div className="library-empty" id="library-empty">Your saved terrains will appear here.</div>
          </section>
        </section>
      </main>

      <div className="project-view" id="project-view" hidden>
        <img id="project-image" alt="Terrain projected full-screen" />
        <div className="project-hint">Press <kbd>ESC</kbd> to return to Fieldcraft</div>
      </div>
      <div className="toast" id="toast" role="status" aria-live="polite" />
    </div>
  );
}
