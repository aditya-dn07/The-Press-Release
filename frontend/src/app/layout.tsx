import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import "./template.css";
import "./discovery.css";
import {ReaderSession} from "@/components/ReaderSession";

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
        <ReaderSession>{children}</ReaderSession>
      </body>
    </html>
  );
}
