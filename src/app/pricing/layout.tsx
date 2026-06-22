import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Press Release Distribution Pricing | The Press Release",
  description: "View Press Release pricing and distribution packages on The Press Release. Find the right option for your business and budget.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
