"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Draft } from "@/lib/releases";

const key = "publisher:submission";
const success = "Your article has been sent for review.";

export function showSubmittedRelease(result: Draft) {
  // A fresh navigation reloads the list even if it was visited before editing.
  // Keep only a short-lived receipt in this tab, never draft text or credentials.
  try {
    sessionStorage.setItem(key, JSON.stringify({ id: result.id, at: Date.now() }));
  } catch {
    window.alert(success);
  }
  window.location.replace("/publisher/releases");
}

function takeReceipt(): string | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    sessionStorage.removeItem(key);
    const { id, at } = JSON.parse(raw);
    const age = Date.now() - at;
    if (age >= 0 && age < 120000 && typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)) return id;
  } catch {
    return null;
  }
  return null;
}

export default function SubmissionNotice() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setId(takeReceipt()));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!id) return null;
  return (
    <div className="submission-notice" role="alert">
      <div>
        <strong>{success}</strong>
        <p>It’s in the editorial queue. <Link prefetch={false} href={"/publisher/releases/" + id}>View article status</Link></p>
      </div>
      <button type="button" onClick={() => setId(null)}>Dismiss</button>
    </div>
  );
}
