import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Press Release Distribution FAQs | The Press Release",
  description: "Find answers to common questions about The Press Release, including submissions, distribution, pricing, and guidelines.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
