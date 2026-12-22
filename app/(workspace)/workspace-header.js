"use client";

import { useState } from "react";
import Link from "next/link";

export default function WorkspaceHeader({ supabase, user, studio = false }) {
  const [error, setError] = useState("");

  async function signOut() {
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setError(signOutError.message || "Could not sign out. Try again.");
        return;
      }
      window.location.replace("/login");
    } catch (signOutError) {
      setError(signOutError.message || "Could not sign out. Try again.");
    }
  }

  return (
    <header className="topbar">
      <a className="brand" href="/dashboard" aria-label="Fieldcraft dashboard">
        <span className="brand-mark" aria-hidden="true">✳</span>
        <span>FIELDCRAFT<span className="brand-sub">TABLETOP TERRAIN STUDIO</span></span>
      </a>
      <nav className="workspace-nav" aria-label="Workspace">
        {studio && <span className="header-note"><span className="status-dot" /> YOUR STUDIO</span>}
        <Link className="button secondary" href="/dashboard">Your maps</Link>
        <Link className={studio ? "button secondary" : "button project-button"} href="/create">Create a map</Link>
        <span className="workspace-user">{user?.email}</span>
        <button className="button secondary" onClick={signOut} type="button">Sign out</button>
      </nav>
      {error && <span className="sign-out-error" role="alert">{error}</span>}
    </header>
  );
}
