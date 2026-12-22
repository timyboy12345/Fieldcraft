"use client";

import { useEffect, useRef, useState } from "react";
import WorkspaceHeader from "../workspace-header";
import { useWorkspaceSession } from "../workspace-session";

export default function CreatePage() {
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
          <h1 id="gate-title">{error ? "Workspace unavailable" : "Loading your workspace…"}</h1>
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
      <WorkspaceHeader supabase={workspace.supabase} user={workspace.user} />

      <main className="workspace">
        <aside className="sidebar">
          <div className="eyebrow">YOUR BATTLEFIELD</div>
          <h1>Shape a world.</h1>
          <p className="intro">Describe the place your party is headed, then choose the illustration style for your map.</p>

          <label className="field-label" htmlFor="prompt">TERRAIN DESCRIPTION</label>
          <textarea id="prompt" maxLength={240} required placeholder="An ancient forest clearing with a winding stream and a ruined watchtower…" />
          <div className="prompt-hint"><span>Try “snowy mountain pass” or “lava cavern”</span><span id="char-count">0 / 240</span></div>

          <fieldset className="style-selector" id="map-styles">
            <legend className="field-label">CHOOSE A MAP STYLE <span className="optional">REQUIRED</span></legend>
            <div className="style-options">
              <label className="style-choice">
                <input className="sr-only" type="radio" name="map-style" value="shadowed" required />
                <img src="/example-maps/Gemini_Generated_Image.jpeg" alt="" />
                <span>Shadowed fantasy</span>
              </label>
              <label className="style-choice">
                <input className="sr-only" type="radio" name="map-style" value="parchment" required />
                <img src="/example-maps/Gemini_Generated_Image-2.jpeg" alt="" />
                <span>Parchment ink</span>
              </label>
              <label className="style-choice">
                <input className="sr-only" type="radio" name="map-style" value="storybook" required />
                <img src="/example-maps/Gemini_Generated_Image-3.jpeg" alt="" />
                <span>Bright storybook</span>
              </label>
              <label className="style-choice">
                <input className="sr-only" type="radio" name="map-style" value="vivid" required />
                <img src="/example-maps/Gemini_Generated_Image-4.jpeg" alt="" />
                <span>Lush illustrated</span>
              </label>
            </div>
          </fieldset>

          <button className="generate-button" id="generate"><span>✦</span> Generate with ChatGPT <kbd>↵</kbd></button>
          <div className="privacy-note" id="privacy-note"><span aria-hidden="true">▣</span> AI-generated maps can take a little while.</div>
        </aside>

        <section className="stage" aria-label="Terrain preview">
          <div className="stage-heading">
            <div>
              <div className="eyebrow">MAP PREVIEW</div>
              <h2 id="map-title">Untitled terrain</h2>
            </div>
            <div className="stage-actions">
              <button className="button secondary" id="save-map" title="Save terrain to Supabase">♧ <span>Save</span></button>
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
            <div className="library-heading"><div><div className="eyebrow">SUPABASE</div><h3>Your saved maps</h3></div><button id="close-library" className="close-button" aria-label="Close saved maps">×</button></div>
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
