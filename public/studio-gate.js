function reportSession(detail) {
  window.dispatchEvent(new CustomEvent("fieldcraft-session", { detail }));
}

async function verifyStudioSession() {
  try {
    const { connectFieldcraftSupabase } = await import("/supabase-browser.js");
    const supabase = await connectFieldcraftSupabase();
    window.FIELDCRAFT_SUPABASE_CLIENT = supabase;

    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      window.location.replace("/");
      return;
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) {
      window.location.replace("/");
      return;
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) window.location.replace("/");
    });
    reportSession({ authenticated: true });
  } catch (error) {
    reportSession({
      error: error.message || "Could not verify your Supabase session. Check your settings and connection.",
    });
  }
}

verifyStudioSession();
