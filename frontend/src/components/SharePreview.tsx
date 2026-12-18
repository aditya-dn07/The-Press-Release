"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { shareLimits } from "../../../backend/src/media/policy";
import { request } from "@/lib/reader-client";
import type { ShareList } from "@/lib/share-types";
import { ReleaseDate } from "./ReleaseNavigation";
export default function SharePreview({
  id,
  heading = 3,
}: {
  id: string;
  heading?: 3 | 4;
}) {
  const [data, setData] = useState<ShareList>(),
    [hours, setHours] = useState<number>(shareLimits.defaultHours),
    [url, setUrl] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [loadFailed, setLoadFailed] = useState(false),
    [status, setStatus] = useState("");
  const pathname = usePathname();
  useEffect(() => {
    void Promise.resolve().then(() => {
      setUrl("");
      setStatus("");
    });
  }, [pathname]);
  useEffect(() => {
    const clear = () => setUrl("");
    window.addEventListener("pagehide", clear);
    window.addEventListener("popstate", clear);
    return () => {
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("popstate", clear);
    };
  }, []);
  const input = useRef<HTMLInputElement>(null), loading = useRef(false),
    path = "client/releases/" + id + "/shares",
    Title = heading === 4 ? "h4" : "h3";
  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      setData(await request<ShareList>("client/releases/" + id + "/shares"));
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    } finally {
      loading.current = false;
    }
  }, [id]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);
  async function create() {
    if (busy) return;
    setBusy(true);
    setError("");
    setUrl("");
    try {
      const r = await request<{ token: string }>(path, "POST", { hours });
      setUrl(window.location.origin + "/preview/" + r.token);
      setStatus("Share link created. Copy it now.");
      await load();
    } catch {
      setError("Could not create a share link. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  async function revoke(linkId: string) {
    if (busy || !window.confirm("Revoke this share preview link?")) return;
    setBusy(true);
    setError("");
    try {
      await request(path + "/" + linkId + "/revoke", "POST", {});
      setUrl("");
      setStatus("Share link revoked.");
      await load();
    } catch {
      setError("Could not revoke the link. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Copied");
    } catch {
      input.current?.focus();
      input.current?.select();
      setStatus("Link selected. Press Ctrl+C or use your device copy action.");
    }
  }
  return (
    <section aria-label="Share preview link">
      <Title>Share preview link</Title>
      <p aria-live="polite">{status}</p>
      {error && <p role="alert">{error}</p>}
      {loadFailed && <>
        <p role="alert">Share links unavailable. Please retry.</p>
        <button type="button" disabled={busy} onClick={() => {
          setLoadFailed(false);
          void load();
        }}>
          Retry share links
        </button>
      </>}
      {!data ? (
        !loadFailed && <p role="status">Loading share links…</p>
      ) : (
        <>
          {!data.eligible ? (
            <p>
              Share links are inactive for this release status. Creation is
              unavailable until it returns to Draft, Submitted, Changes
              Requested or Resubmitted.
            </p>
          ) : data.active >= shareLimits.active ? (
            <p>
              {shareLimits.active === 3 ? "Three" : String(shareLimits.active)}{" "}
              active links already exist. Revoke one before creating another.
            </p>
          ) : (
            <>
              <label htmlFor={"share-expiry-" + id}>Share link expiry</label>
              <select
                id={"share-expiry-" + id}
                value={hours}
                disabled={busy}
                onChange={(e) => setHours(Number(e.target.value))}
              >
                {shareLimits.hours.map((h) => (
                  <option key={h} value={h}>
                    {h === 168 ? "7 days" : h + " hours"}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy}
                onClick={() => void create()}
              >
                Create share link
              </button>
            </>
          )}
          {url && (
            <>
              <label htmlFor={"share-url-" + id}>One-time share URL</label>
              <input
                ref={input}
                id={"share-url-" + id}
                readOnly
                value={url}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="button" onClick={() => void copy()}>
                Copy share link
              </button>
              <p>
                This link will not be shown again. Anyone with the link can view
                the current draft until it expires or you revoke it. Contact
                details and boilerplate are not shown.
              </p>
            </>
          )}
          {!data.items.length ? (
            <p>No share preview links.</p>
          ) : (
            <ul>
              {data.items.map((link) => (
                <li key={link.id}>
                  <p>
                    Created by {link.creator} · {link.status}
                  </p>
                  <p>
                    Created <ReleaseDate value={link.createdAt} includeTime /> ·
                    Expires <ReleaseDate value={link.expiresAt} includeTime />
                  </p>
                  <p>
                    Last opened:{" "}
                    {link.lastAccessedAt ? (
                      <ReleaseDate value={link.lastAccessedAt} includeTime />
                    ) : (
                      "Never"
                    )}
                  </p>
                  {link.canRevoke && link.status !== "Revoked" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void revoke(link.id)}
                    >
                      Revoke link
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
