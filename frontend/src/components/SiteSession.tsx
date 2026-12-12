"use client";
import { usePathname } from "next/navigation";
import { ReaderSession } from "./ReaderSession";
export default function SiteSession({
  children,
}: {
  children: React.ReactNode;
}) {
  return usePathname().startsWith("/preview/") ? (
    <>{children}</>
  ) : (
    <ReaderSession>{children}</ReaderSession>
  );
}
