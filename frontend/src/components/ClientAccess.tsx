"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReader } from "./ReaderSession";
import { request } from "@/lib/reader-client";
export default function ClientAccess() {
  const { me } = useReader(),
    [member, setMember] = useState(false);
  useEffect(() => {
    if (me)
      void request<{ member: boolean }>("client/context")
        .then((r) => setMember(r.member))
        .catch(() => {});
  }, [me]);
  return me ? (
    <Link prefetch={false} href={member ? "/publisher" : "/publisher/start"}>
      {member ? "Publisher dashboard" : "Become a Publisher"}
    </Link>
  ) : null;
}
