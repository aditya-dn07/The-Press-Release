import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "All Press Releases New Zealand | The Press Release",
  description: "Explore all New Zealand press releases on The Press Release and stay updated with business news, product launches, and company stories.",
};

export default function PressReleasesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
