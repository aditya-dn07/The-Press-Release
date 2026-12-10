import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import "./template.css";
import "./discovery.css";

export const metadata: Metadata = {
  title: "Top New Zealand Press Release Distribution Service Agency",
  description: "Boost brand exposure with The Press Release, a trusted New Zealand Press Release Distribution Service Agency. Share your story with confidence.",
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
        {children}
      </body>
    </html>
  );
}
