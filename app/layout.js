import "../styles.css";

export const metadata = {
  title: "Fieldcraft — Tabletop Terrain Studio",
  description: "An offline-first terrain maker for tabletop RPG sessions.",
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
