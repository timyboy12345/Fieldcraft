"use client";

import { useEffect, useRef } from "react";

export default function Home() {
  const scriptsStarted = useRef(false);

  useEffect(() => {
    if (scriptsStarted.current) return;
    scriptsStarted.current = true;

    const appScript = document.createElement("script");
    appScript.src = "/app.js";
    appScript.async = false;
    appScript.onerror = () => console.error("Could not load the Fieldcraft app.");

    const configScript = document.createElement("script");
    configScript.src = "/supabase-config.js";
    configScript.async = false;
    configScript.onload = () => document.body.append(appScript);
    configScript.onerror = () => console.error("Could not load the Supabase configuration.");
    document.body.append(configScript);
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Fieldcraft home">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>FIELDCRAFT<span className="brand-sub">TABLETOP TERRAIN STUDIO</span></span>
        </a>
        <div className="header-note"><span className="status-dot" /> <span id="workspace-mode">LOCAL WORKSPACE</span></div>
      </header>

      <main className="workspace">
        <aside className="sidebar">
          <div className="eyebrow">YOUR BATTLEFIELD</div>
          <h1>Shape a world.</h1>
          <p className="intro">Describe the place your party is headed. Add a sketch to guide the layout.</p>

          <label className="field-label" htmlFor="prompt">TERRAIN DESCRIPTION</label>
          <textarea id="prompt" maxLength={240} placeholder="An ancient forest clearing with a winding stream and a ruined watchtower…" />
          <div className="prompt-hint"><span>Try “snowy mountain pass” or “lava cavern”</span><span id="char-count">0 / 240</span></div>

          <div className="section-heading">
            <span className="field-label">SKETCH THE LAYOUT</span>
            <span className="optional">OPTIONAL</span>
          </div>
          <div className="sketch-tools" role="toolbar" aria-label="Sketch tools">
            <button className="tool-button active" data-color="#24352c" aria-label="Dark ink" title="Dark ink"><span className="swatch ink" /></button>
            <button className="tool-button" data-color="#3286a0" aria-label="Water" title="Water"><span className="swatch water" /></button>
            <button className="tool-button" data-color="#a34d40" aria-label="Structures" title="Structures"><span className="swatch structure" /></button>
            <button className="tool-button" data-color="#d5a843" aria-label="Points of interest" title="Points of interest"><span className="swatch gold" /></button>
            <span className="tool-divider" />
            <button className="tool-button eraser" id="eraser" aria-label="Eraser" title="Eraser">⌫</button>
            <button className="tool-button clear-sketch" id="clear-sketch" aria-label="Clear sketch" title="Clear sketch">Clear</button>
          </div>
          <div className="sketch-wrap">
            <canvas id="sketch" width="900" height="600" aria-label="Draw your terrain layout" />
            <span className="sketch-caption">DRAW ROADS, RIVERS, WALLS &amp; LANDMARKS</span>
          </div>

          <button className="generate-button" id="generate"><span>✦</span> Generate terrain <kbd>↵</kbd></button>
          <div className="privacy-note" id="privacy-note"><span aria-hidden="true">▣</span> Generated here. Cloud storage is optional.</div>

          <section className="cloud-panel" aria-labelledby="cloud-title">
            <div className="cloud-heading">
              <div><div className="eyebrow">OPTIONAL SYNC</div><h2 id="cloud-title">Supabase cloud</h2></div>
              <span className="cloud-indicator" id="cloud-indicator">LOCAL</span>
            </div>
            <p className="cloud-copy" id="cloud-copy">Maps stay in this browser unless you connect a Supabase project.</p>
            <div className="cloud-credentials" id="cloud-credentials" hidden>
              <label className="sr-only" htmlFor="cloud-email">Email</label>
              <input id="cloud-email" type="email" autoComplete="email" placeholder="Email address" />
              <label className="sr-only" htmlFor="cloud-password">Password</label>
              <input id="cloud-password" type="password" autoComplete="current-password" placeholder="Password" />
              <div className="cloud-actions">
                <button className="button secondary" id="cloud-sign-in">Sign in</button>
                <button className="button secondary" id="cloud-sign-up">Create account</button>
              </div>
            </div>
            <div className="cloud-account" id="cloud-account" hidden>
              <span className="cloud-email" id="cloud-user-email" />
              <button className="button secondary" id="cloud-sign-out">Sign out</button>
            </div>
            <div className="cloud-status" id="cloud-status" role="status" aria-live="polite">Local saves are ready.</div>
          </section>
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
