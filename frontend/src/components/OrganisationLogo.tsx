"use client";
import { useEffect, useRef, useState } from "react";
import ReleaseImage from "./ReleaseImage";
import { request } from "@/lib/reader-client";
import { type LogoState, mib } from "@/lib/client-media";
export default function OrganisationLogo() {
  const [data, setData] = useState<LogoState>(),
    [file, setFile] = useState<File | null>(null),
    [rights, setRights] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    void request<LogoState>("client/logo")
      .then(setData)
      .catch(() => setError("Logo unavailable. Reload to retry."));
  }, []);
  async function change(remove = false) {
    if (busy) return;
    if (!remove && (!file || !rights)) {
      setError(!file ? "Choose a logo image." : "Confirm logo image rights.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("Saving logo…");
    try {
      const form = new FormData();
      if (file) form.append("file", file);
      form.append("rights", "true");
      const result = await request<LogoState>(
        "client/logo",
        remove ? "DELETE" : "POST",
        remove ? {} : form,
      );
      setData(result);
      setFile(null);
      setRights(false);
      if (input.current) input.current.value = "";
      setMessage(remove ? "Logo removed." : "Logo saved.");
    } catch (e) {
      setError(
        (e as Error).message +
          " Your selected file and rights choice are preserved. Retry.",
      );
      setMessage("Logo save failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label="Organisation logo">
      <h2>Organisation logo</h2>
      <p aria-live="polite">{message}</p>
      {error && (
        <p id="logo-error" role="alert">
          {error}
        </p>
      )}
      {!data ? (
        <p>Loading logo…</p>
      ) : (
        <>
          <p>
            Organisation assets: {data.usage.assets} of {data.limits.assets}.
            Processed storage: {mib(data.usage.storageBytes)} of{" "}
            {mib(data.limits.storageBytes)} MiB.
          </p>
          {data.logo ? (
            <ReleaseImage
              unoptimized
              src={data.logo.url}
              alt={data.logo.altText}
              width={data.logo.width}
              height={data.logo.height}
              className="newsroom-logo"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <p>No organisation logo.</p>
          )}
          <fieldset disabled={busy}>
            <legend>Upload or replace logo</legend>
            <p>
              JPEG, PNG or static WebP, at least {data.limits.logoWidth} ×{" "}
              {data.limits.logoHeight} pixels. Maximum{" "}
              {mib(data.limits.fileBytes)} MiB.
            </p>
            <label htmlFor="logo-file">Logo image</label>
            <input
              id="logo-file"
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-describedby={error ? "logo-error" : undefined}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <label>
              <input
                type="checkbox"
                checked={rights}
                onChange={(e) => setRights(e.target.checked)}
                aria-describedby={error ? "logo-error" : undefined}
              />
              Logo rights declaration (placeholder): {data.rightsWording}
            </label>
            <button type="button" onClick={() => void change()}>
              {data.logo ? "Replace logo" : "Upload logo"}
            </button>
            {data.logo && (
              <button type="button" onClick={() => void change(true)}>
                Remove logo
              </button>
            )}
          </fieldset>
        </>
      )}
    </section>
  );
}
