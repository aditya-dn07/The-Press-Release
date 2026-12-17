"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useReader } from "./ReaderSession";
import { request } from "@/lib/reader-client";
export default function InvitationAccept({
  organisation,
}: {
  organisation: string;
}) {
  const token = useRef(""),
    capturedOrganisation = useRef<string | null>(null),
    { me, ready } = useReader(),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    // The fragment is already cleared when Strict Mode replays this effect.
    if (capturedOrganisation.current === organisation) return;
    capturedOrganisation.current = organisation;
    token.current = location.hash.slice(1);
    history.replaceState(null, "", location.pathname);
  }, [organisation]);
  if (!ready) return <p role="status">Loading…</p>;
  if (!me)
    return (
      <>
        <p>
          Sign in with the invited, verified email address, then reopen the
          invitation link.
        </p>
        <Link href="/publisher/login">Log in</Link>
      </>
    );
  return (
    <>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await request(
              "organisations/" + organisation + "/invitations/accept",
              "POST",
              { token: token.current },
            );
            location.assign("/publisher");
          } catch {
            setMessage(
              "Invitation could not be accepted. Check the email address, expiry and existing membership.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        Accept Contributor invitation
      </button>
      <p role="status">{message}</p>
    </>
  );
}
