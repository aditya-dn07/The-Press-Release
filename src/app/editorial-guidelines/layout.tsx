import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Editorial Guidelines | The Press Release",
  description: "Review the editorial guidelines for publishing on The Press Release. Learn our standards for news submissions, formatting, and content.",
};

export default function EditorialGuidelinesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
