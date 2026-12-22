import "../styles.css";

export const metadata = {
  title: "Fieldcraft — Tabletop Terrain Studio",
  description: "A private tabletop terrain studio with Supabase sign-in and cloud saves.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
