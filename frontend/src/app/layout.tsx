import type { Metadata } from "next";
import "@fontsource-variable/public-sans/wght.css";
import "@fontsource-variable/public-sans/wght-italic.css";
import "./globals.css";
import "./template.css";
import "./discovery.css";
import "./workspace.css";
import "./editorial.css";
import "./auth.css";
import SiteSession from "@/components/SiteSession";

export const maxDuration = 60;

export const metadata: Metadata = {
  title: "The Press Release",
  description: "Read press releases from across New Zealand.",
  icons: {
    icon: "/assets/favicon.png",
    shortcut: "/assets/favicon.png",
    apple: "/assets/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light">
      <body className="antialiased">
        <SiteSession>{children}</SiteSession>
      </body>
    </html>
  );
}
