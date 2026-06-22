import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Press Release Distribution By Locations | The Press Release",
  description: "Explore press release distribution by locations on The Press Release and discover local business news, events, and company updates.",
};

export default function LocationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
