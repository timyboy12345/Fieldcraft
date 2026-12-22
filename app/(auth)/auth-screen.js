"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "../lib/supabase/client";

export default function AuthScreen({ mode }) {
  const [supabase, setSupabase] = useState(null);
  const [status, setStatus] = useState({ message: "Connecting to Supabase…", error: false });
  const [busy, setBusy] = useState(true);
  const emailInput = useRef(null);
  const passwordInput = useRef(null);
  const isSignUp = mode === "sign-up";

  useEffect(() => {
    let active = true;
    let client;
    let subscription;

    async function initializeAuth() {
      try {
        client = createClient();
        window.FIELDCRAFT_SUPABASE_CLIENT = client;
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        if (!active) return;
        if (data.session) {
          window.location.replace("/dashboard");
          return;
        }

        const { data: authState } = client.auth.onAuthStateChange((_event, session) => {
          if (session) window.location.replace("/dashboard");
        });
        subscription = authState.subscription;
        setSupabase(client);
        setBusy(false);
        setStatus({ message: "Sign in to your account or create one to continue.", error: false });
      } catch (error) {
        if (!active) return;
        setBusy(false);
        setStatus({
          message: error.message || "Could not connect to Supabase. Check your project settings.",
          error: true,
        });
      }
    }

    initializeAuth();
    return () => {
      active = false;
      subscription?.unsubscribe();
      if (window.FIELDCRAFT_SUPABASE_CLIENT === client) {
        delete window.FIELDCRAFT_SUPABASE_CLIENT;
      }
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!supabase || busy) return;

    setBusy(true);
    setStatus({ message: isSignUp ? "Creating your account…" : "Signing in…", error: false });
    try {
      const credentials = {
        email: emailInput.current.value.trim(),
        password: passwordInput.current.value,
      };
      const result = isSignUp
        ? await supabase.auth.signUp({
          ...credentials,
          options: { emailRedirectTo: `${window.location.origin}/dashboard` },
        })
        : await supabase.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      passwordInput.current.value = "";

      if (isSignUp && !result.data.session) {
        setStatus({ message: "Account created. Check your email to confirm, then sign in.", error: false });
        setBusy(false);
        return;
      }
      window.location.replace("/dashboard");
    } catch (error) {
      setStatus({ message: error.message || "Authentication failed. Try again.", error: true });
      setBusy(false);
    }
  }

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

        <form id="auth-form" className="auth-form" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="auth-email">EMAIL</label>
          <input ref={emailInput} id="auth-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required disabled={busy} />
          <label className="field-label" htmlFor="auth-password">PASSWORD</label>
          <input ref={passwordInput} id="auth-password" name="password" type="password" autoComplete={isSignUp ? "new-password" : "current-password"} minLength={6} placeholder="At least 6 characters" required disabled={busy} />
          <div className="auth-actions">
            <button className="generate-button" type="submit" name="action" value={mode} disabled={busy}>
              {isSignUp ? "Create account" : "Sign in"}
            </button>
          </div>
        </form>
        <p className={`auth-status${status.error ? " error" : ""}`} id="auth-status" role={status.error ? "alert" : "status"} aria-live="polite">{status.message}</p>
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
