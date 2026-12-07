import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Press Release Distribution By Industry | The Press Release",
  description: "Explore press release distribution by industry with The Press Release. Share business news across targeted sectors in New Zealand today.",
};

export default function IndustriesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
