const authForm = document.querySelector("#auth-form");
const authStatus = document.querySelector("#auth-status");
const authButtons = authForm.querySelectorAll("button");
const emailInput = document.querySelector("#auth-email");
const passwordInput = document.querySelector("#auth-password");

function showAuthStatus(message, isError = false) {
  authStatus.textContent = message;
  authStatus.classList.toggle("error", isError);
  authStatus.setAttribute("role", isError ? "alert" : "status");
}

async function initializeAuth() {
  try {
    const { connectFieldcraftSupabase } = await import("/supabase-browser.js");
    const supabase = await connectFieldcraftSupabase();
    window.FIELDCRAFT_SUPABASE_CLIENT = supabase;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session) {
      window.location.replace("/dashboard");
      return;
    }

    authForm.querySelectorAll("input, button").forEach((control) => { control.disabled = false; });
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session) window.location.replace("/dashboard");
    });
    showAuthStatus("Sign in to your account or create one to continue.");
  } catch (error) {
    showAuthStatus(error.message || "Could not connect to Supabase. Check your project settings.", true);
  }
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const action = event.submitter?.value;
  if (!["sign-in", "sign-up"].includes(action)) return;
  authButtons.forEach((button) => { button.disabled = true; });
  showAuthStatus(action === "sign-in" ? "Signing in…" : "Creating your account…");

  try {
    const supabase = window.FIELDCRAFT_SUPABASE_CLIENT;
    const credentials = { email: emailInput.value.trim(), password: passwordInput.value };
    const result = action === "sign-in"
      ? await supabase.auth.signInWithPassword(credentials)
      : await supabase.auth.signUp({
        ...credentials,
        options: { emailRedirectTo: `${window.location.origin}/dashboard` },
      });
    if (result.error) throw result.error;
    passwordInput.value = "";

    if (action === "sign-up" && !result.data.session) {
      showAuthStatus("Account created. Check your email to confirm, then sign in.");
      authButtons.forEach((button) => { button.disabled = false; });
      return;
    }
    window.location.replace("/dashboard");
  } catch (error) {
    showAuthStatus(error.message || "Authentication failed. Try again.", true);
    authButtons.forEach((button) => { button.disabled = false; });
  }
});

initializeAuth();
