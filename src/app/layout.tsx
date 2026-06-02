import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mastery Arcade | Accuracy-First Classroom Games",
  description:
    "AI-powered classroom learning platform that combines competitive gameplay, formative assessment, and adaptive remediation. Because accuracy matters more than speed.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="arcade" className={`${inter.variable}`}>
      <body className="min-h-screen bg-base-dark bg-grid antialiased">
        {children}
      </body>
    </html>
  );
}
