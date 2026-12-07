import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Featured Press Releases New Zealand | The Press Release",
  description: "Explore featured press releases from New Zealand businesses on The Press Release. Discover trending news, launches, and company updates.",
};

export default function FeaturedPressReleasesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
