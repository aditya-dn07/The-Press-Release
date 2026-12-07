import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How Press Release Distribution Works | The Press Release",
  description: "Discover how to publish your news with The Press Release and reach audiences through our simple distribution process.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
