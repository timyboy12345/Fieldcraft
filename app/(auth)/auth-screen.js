"use client";

import { useEffect, useRef } from "react";

export default function AuthScreen({ mode }) {
  const scriptStarted = useRef(false);
  const isSignUp = mode === "sign-up";

  useEffect(() => {
    if (scriptStarted.current) return;
    scriptStarted.current = true;

    window.FIELDCRAFT_SUPABASE_CONFIG = {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
      publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
    };

    const authScript = document.createElement("script");
    authScript.src = "/auth.js";
    authScript.onerror = () => {
      const status = document.querySelector("#auth-status");
      status.textContent = "Could not load authentication. Refresh the page to try again.";
      status.classList.add("error");
    };
    document.body.append(authScript);
  }, []);

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="brand auth-brand" href="/" aria-label="Fieldcraft home">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>FIELDCRAFT<span className="brand-sub">TABLETOP TERRAIN STUDIO</span></span>
        </a>
        <div className="eyebrow">YOUR TABLETOP TERRAIN STUDIO</div>
        <h1 id="auth-title">{isSignUp ? "Create your account." : "Welcome, world-shaper."}</h1>
        <p className="auth-intro">
          {isSignUp
            ? "Create an account to save your maps and open your private terrain studio."
            : "Sign in to open your private terrain studio."}
        </p>

        <form id="auth-form" className="auth-form">
          <label className="field-label" htmlFor="auth-email">EMAIL</label>
          <input id="auth-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required disabled />
          <label className="field-label" htmlFor="auth-password">PASSWORD</label>
          <input id="auth-password" name="password" type="password" autoComplete={isSignUp ? "new-password" : "current-password"} minLength={6} placeholder="At least 6 characters" required disabled />
          <div className="auth-actions">
            <button className="generate-button" type="submit" name="action" value={mode} disabled>
              {isSignUp ? "Create account" : "Sign in"}
            </button>
          </div>
        </form>
        <p className="auth-status" id="auth-status" role="status" aria-live="polite">Connecting to Supabase…</p>
        <p className="auth-switch">
          {isSignUp ? "Already have an account? " : "New to Fieldcraft? "}
          <a className="auth-link" href={isSignUp ? "/login" : "/signup"}>
            {isSignUp ? "Sign in" : "Create an account"}
          </a>
        </p>
        <p className="auth-footnote">Your maps are private to your Supabase account. Terrain generation happens in your browser.</p>
      </section>
    </main>
  );
}
