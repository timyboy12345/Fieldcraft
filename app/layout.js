import { SpeedInsights } from '@vercel/speed-insights/next';
import "../styles.css";
import { connection } from "next/server";

export const metadata = {
  title: "Fieldcraft — Tabletop Terrain Studio",
  description: "A private tabletop terrain studio with Supabase sign-in and cloud saves.",
  icons: {
    icon: "/favicon.svg",
  },
};

function getSupabaseConfigError() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  const keys = [
    ["NEXT_PUBLIC_SUPABASE_URL", url],
    ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", publishableKey],
    ["SUPABASE_SECRET_KEY", secretKey],
  ];

  if (keys.some(([, value]) => !value)) {
    const keyStatus = keys.map(([name, value]) => `${name}: ${value ? "set" : "not set"}`).join("; ");
    return `Supabase configuration status: ${keyStatus}. Set missing keys in Vercel, then redeploy.`;
  }
  if (!publishableKey.startsWith("sb_publishable_")) {
    return "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must contain a Supabase publishable key.";
  }
  if (!secretKey.startsWith("sb_secret_")) {
    return "SUPABASE_SECRET_KEY must contain a Supabase secret key. Keep it server-side; never add a NEXT_PUBLIC_ prefix.";
  }

  try {
    const projectUrl = new URL(url);
    const localHost = ["localhost", "127.0.0.1"].includes(projectUrl.hostname);
    if ((projectUrl.protocol !== "https:" && !(localHost && projectUrl.protocol === "http:")) || projectUrl.pathname !== "/" || projectUrl.search || projectUrl.hash) {
      return "NEXT_PUBLIC_SUPABASE_URL must be an HTTPS Supabase Project URL.";
    }
  } catch {
    return "NEXT_PUBLIC_SUPABASE_URL must be a valid Supabase Project URL.";
  }

  return "";
}

export default async function RootLayout({ children }) {
  await connection();
  const configError = getSupabaseConfigError();

  return (
    <html
      lang="en"
      data-supabase-url={process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || ""}
      data-supabase-publishable-key={process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || ""}
    >
      <body>
        {configError
          ? (
            <main className="auth-shell">
              <section className="auth-card" aria-labelledby="config-error-title">
                <h1 id="config-error-title">Supabase setup required</h1>
                <p className="auth-status error" role="alert">{configError}</p>
              </section>
            </main>
          )
          : children}

          <SpeedInsights />
      </body>
    </html>
  );
}
