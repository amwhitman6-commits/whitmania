import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mastery Arcade | Accuracy-First Classroom Games",
  description:
    "AI-powered classroom learning platform that combines competitive gameplay, formative assessment, and adaptive remediation. Because accuracy matters more than speed.",
  icons: { icon: "/favicon.ico" },
};

// Applied before first paint so a teacher who chose dark never sees a flash of
// paper. Kept inline and tiny for that reason — it must not wait on a bundle.
const themeScript = `
try {
  var t = localStorage.getItem("ma-theme");
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
