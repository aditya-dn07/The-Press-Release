"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import ReleaseImage from "./ReleaseImage";
import FieldLabel from "./FieldLabel";
import { request, ApiError } from "@/lib/reader-client";
import type { MediaState, ClientImage } from "@/lib/client-media";
import { mib } from "@/lib/client-media";
type Fields = Pick<ClientImage, "altText" | "caption" | "credit">;
const fields = (i: ClientImage): Fields => ({
  altText: i.altText,
  caption: i.caption,
  credit: i.credit,
});
function RestoreImage({ path, onRestored }: { path: string; onRestored: () => void }) {
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function restore() {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    const data = new FormData();
    data.append("file", file);
    try {
      await request(path, "POST", data);
      onRestored();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Unable to restore the image. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return <fieldset disabled={busy}>
    <legend>Image unavailable</legend>
    <p>Choose the original file. Only an exact match can be restored.</p>
    <label><FieldLabel>Original image</FieldLabel><input type="file" aria-required="true" accept="image/jpeg,image/png,image/webp"
      onChange={e => setFile(e.target.files?.[0])}/></label>
    <button type="button" disabled={!file} onClick={() => void restore()}>
      {busy ? "Restoring…" : "Restore original image"}
    </button>
    {error && <p role="alert">{error}</p>}
  </fieldset>;
}
export default function ReleaseMedia({
  id,
  mode = "edit",
  canRestore = false,
  locked = false,
  before,
  after,
  onDirty,
  onValidated,
  onMedia,
  headline,
  manage,
}: {
  id: string;
  mode?: "edit" | "social" | "summary" | "featured";
  canRestore?: boolean;
  onMedia?: (media:MediaState)=>void;
  headline?:string;
  manage?:()=>void;
  locked?: boolean;
  before?: () => Promise<number | null>;
  after?: (revision?: number, error?: ApiError) => void;
  onDirty?: (dirty: boolean) => void;
  onValidated?: (missing: boolean | null) => void;
}) {
  const [restored, setRestored] = useState<Record<string, number>>({});
  const [data, setData] = useState<MediaState>(),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [rights, setRights] = useState(false),
    [values, setValues] = useState<Record<string, Fields>>({}),
    [video, setVideo] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const path = "client/releases/" + id + "/media";
  const load = useCallback(
    () =>
      request<MediaState>("client/releases/" + id + "/media")
        .then((r) => {
          setData(r);
          onMedia?.(r);
          setValues(Object.fromEntries(r.images.map((i) => [i.id, fields(i)])));
          setVideo(r.videoUrl ?? "");
          setError("");
          onValidated?.(r.images.some((i) => !i.altText.trim()));
        })
        .catch(() => {
          onValidated?.(null);
          setError("Media unavailable. Reload to retry.");
        }),
    [id, onValidated, onMedia],
  );
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    const dirty =
      mode === "edit" &&
      !!data &&
      (!!file ||
        video !== (data.videoUrl ?? "") ||
        data.images.some(
          (i) => JSON.stringify(values[i.id]) !== JSON.stringify(fields(i)),
        ));
    onDirty?.(dirty);
  }, [file, video, values, data, mode, onDirty]);
  useEffect(() => () => onDirty?.(false), [onDirty]);
  async function action(
    suffix: string,
    method: string,
    body: Record<string, unknown> | FormData,
    savedId?: string,
  ) {
    if (busy || locked || !before) return;
    setBusy(true);
    setError("");
    setStatus("Saving media…");
    let started = false;
    try {
      const revision = await before();
      if (revision === null) {
        setStatus("Save or reload the draft before changing media.");
        return;
      }
      started = true;
      const payload = body instanceof FormData ? body : { ...body, revision };
      if (payload instanceof FormData)
        payload.set("revision", String(revision));
      const r = await request<MediaState>(path + suffix, method, payload);
      setData(r);
      onMedia?.(r);
      setValues((prev) =>
        Object.fromEntries(
          r.images.map((i) => [
            i.id,
            i.id === savedId ? fields(i) : (prev[i.id] ?? fields(i)),
          ]),
        ),
      );
      if (suffix === "/video") setVideo(r.videoUrl ?? "");
      if (method === "POST") {
        setFile(null);
        setRights(false);
        if (input.current) input.current.value = "";
      }
      onValidated?.(r.images.some((i) => !i.altText.trim()));
      after?.(r.revision);
      setStatus("Media saved.");
    } catch (e) {
      const problem =
        e instanceof ApiError
          ? e
          : new ApiError(
              "Media request failed. Retry; your form is preserved.",
              503,
            );
      setError(problem.message + " Your form is preserved. Please retry.");
      setStatus("Media save failed.");
      if (started) after?.(undefined, problem);
    } finally {
      setBusy(false);
    }
  }
  function upload() {
    if (!file) {
      setError("Choose an image to upload.");
      return;
    }
    if (!rights) {
      setError("Confirm image rights before uploading.");
      return;
    }
    const form = new FormData();
    form.append("file", file);
    form.append("rights", "true");
    void action("", "POST", form);
  }
  if(mode==="featured"){
    const hero=data?.images.find(i=>i.hero),thumb=hero?.variants.thumb;
    return <section className="release-cover" aria-label="Featured image">
      <div className="release-cover-preview">
        {thumb?<ReleaseImage unoptimized src={thumb.url} width={thumb.width} height={thumb.height} alt={hero?.altText||"Featured image awaiting alt text"} fallback={<span>Image unavailable</span>}/>:
          <span>{error?"Image unavailable":data?"No image selected":"Loading image…"}</span>}
        <strong>{headline?.trim()||"Your release headline"}</strong>
      </div>
      <div>
        <h4>Featured image</h4>
        <p>Shown on release cards across the homepage, archive and search. The first upload is selected automatically.</p>
        {data&&data.images.length>0&&<label>Card image
          <select value={hero?.id??""} disabled={locked||busy}
            onChange={e=>void action("/hero","PATCH",{hero:e.target.value})}>
            {!hero&&<option value="" disabled>Choose an image</option>}
            {data.images.map((image,index)=><option key={image.id} value={image.id}>Image {index+1} · {image.altText||"Needs alt text"}</option>)}
          </select></label>}
        {hero&&!hero.altText.trim()&&<p>Add alt text in Media before submitting.</p>}
        {manage&&<button type="button" onClick={manage} disabled={busy}>{hero?"Manage release images":"Add featured image"}</button>}
        <span aria-live="polite">{busy?"Saving selection…":status}</span>
        {error&&<p role="alert">{error} <button type="button" onClick={()=>void load()}>Reload images</button></p>}
      </div>
    </section>;
  }
  const Title = mode === "summary" ? "h3" : "h4";
  const ItemTitle = mode === "summary" ? "h4" : "h5";
  const label =
    mode === "summary"
      ? "Media summary"
      : mode === "social"
        ? "Social image"
        : "Release media";
  return (
    <section aria-label={label} className="release-media">
      <Title>{label}</Title>
      <p aria-live="polite">{busy ? "Saving media…" : status}</p>
      {error && (
        <p role="alert" id={"media-error-" + mode}>
          {error}
        </p>
      )}
      {!data ? (
        <>
          <p>Loading media…</p>
          <button type="button" onClick={() => void load()}>
            Reload media
          </button>
        </>
      ) : (
        <>
          <p>
            Release images: {data.images.length} of {data.limits.images}.
            Organisation assets: {data.usage.assets} of {data.limits.assets}.
            Processed storage: {mib(data.usage.storageBytes)} of{" "}
            {mib(data.limits.storageBytes)} MiB.
          </p>
          {mode === "edit" && (
            <fieldset disabled={busy || locked}>
              <legend>Upload a release image</legend>
              <p>The first image becomes the featured image. Select a different image below to change the article card.</p>
              <p>
                JPEG, PNG or static WebP. Maximum {mib(data.limits.fileBytes)}{" "}
                MiB; at least {data.limits.releaseWidth} × {data.limits.releaseHeight} pixels. Maximum {data.limits.dimension} × {data.limits.dimension}, {data.limits.pixels/1000000} megapixels. Up to{" "}
                {data.limits.uploadsPerHour} uploads per hour.
              </p>
              <label htmlFor="release-image"><FieldLabel>Release image</FieldLabel></label>
              <input
                ref={input}
                id="release-image"
                type="file"
                aria-required="true"
                accept="image/jpeg,image/png,image/webp"
                aria-describedby={error ? "media-error-edit" : undefined}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <label>
                <input
                  type="checkbox"
                  checked={rights}
                  aria-required="true"
                  onChange={(e) => setRights(e.target.checked)}
                  aria-describedby={error ? "media-error-edit" : undefined}
                />
                <FieldLabel>Image rights declaration (placeholder): {data.rightsWording}</FieldLabel>
              </label>
              <button type="button" onClick={upload}>
                Upload image
              </button>
            </fieldset>
          )}
          {mode === "social" ? (
            <label>
              Social image
              <select
                value={data.socialImageAssetId ?? ""}
                disabled={busy || locked}
                onChange={(e) =>
                  void action("/social", "PATCH", {
                    social: e.target.value || null,
                  })
                }
              >
                <option value="">Use featured image (default)</option>
                {data.images.map((i, n) => (
                  <option key={i.id} value={i.id}>
                    Image {n + 1}: {i.altText || "alt text needed"}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              {!data.images.length && (
                <p>No images attached. A release without media is valid.</p>
              )}
              {data.images.map((i, n) => (
                <article
                  className="media-item"
                  key={i.id}
                  aria-label={"Image " + (n + 1)}
                >
                  <ItemTitle>
                    Image {n + 1}
                    {i.hero ? " · Featured image" : ""}
                  </ItemTitle>
                  {i.variants.thumb && (
                    <ReleaseImage
                      key={restored[i.id] ?? 0}
                      unoptimized
                      src={i.variants.thumb.url}
                      fallback={canRestore ? <RestoreImage path={path + "/" + i.id + "/restore"}
                        onRestored={() => {
                          setRestored(prev => ({...prev, [i.id]: (prev[i.id] ?? 0) + 1}));
                          setStatus("Original image restored.");
                        }}/> : <div className="release-image-alt">Image unavailable</div>}
                      width={i.variants.thumb.width}
                      height={i.variants.thumb.height}
                      alt={i.altText || "Uploaded image awaiting alt text"}
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  {mode === "edit" ? (
                    <fieldset disabled={busy || locked}>
                      <legend>Image {n + 1} metadata</legend>
                      {(["altText", "caption", "credit"] as const).map(
                        (key) => (
                          <label key={key}>
                            <FieldLabel required={key === "altText"}>{key === "altText"
                              ? "Alt text (required before submit)"
                              : key === "caption"
                                ? "Caption"
                                : "Credit"}</FieldLabel>
                            <input
                              value={values[i.id]?.[key] ?? ""}
                              aria-required={key === "altText" || undefined}
                              maxLength={
                                data.limits[key === "altText" ? "alt" : key]
                              }
                              aria-describedby={
                                error ? "media-error-edit" : undefined
                              }
                              onChange={(e) =>
                                setValues((v) => ({
                                  ...v,
                                  [i.id]: { ...v[i.id], [key]: e.target.value },
                                }))
                              }
                            />
                          </label>
                        ),
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void action("/" + i.id, "PATCH", values[i.id], i.id)
                        }
                      >
                        Save image {n + 1} metadata
                      </button>
                      <label>
                        <input
                          type="radio"
                          name="hero-image"
                          checked={i.hero}
                          onChange={() =>
                            void action("/hero", "PATCH", { hero: i.id })
                          }
                        />
                        Use image {n + 1} as featured image for release cards
                      </label>
                      <button
                        type="button"
                        disabled={n === 0}
                        onClick={() => {
                          const order = data.images.map((i) => i.id);
                          [order[n - 1], order[n]] = [order[n], order[n - 1]];
                          void action("/order", "PATCH", { order });
                        }}
                      >
                        Move image {n + 1} up
                      </button>
                      <button
                        type="button"
                        disabled={n === data.images.length - 1}
                        onClick={() => {
                          const order = data.images.map((i) => i.id);
                          [order[n + 1], order[n]] = [order[n], order[n + 1]];
                          void action("/order", "PATCH", { order });
                        }}
                      >
                        Move image {n + 1} down
                      </button>
                      <button
                        type="button"
                        onClick={() => void action("/" + i.id, "DELETE", {})}
                      >
                        Remove image {n + 1}
                      </button>
                    </fieldset>
                  ) : (
                    <p>
                      {i.altText || "Alt text required before submit."}
                      {i.caption && " · " + i.caption}
                      {i.credit && " · " + i.credit}
                    </p>
                  )}
                </article>
              ))}
              {mode === "edit" ? (
                <fieldset disabled={busy || locked}>
                  <legend>Optional video link</legend>
                  <label>
                    Video link (HTTPS YouTube or Vimeo)
                    <input
                      type="url"
                      value={video}
                      maxLength={data.limits.videoLength}
                      aria-describedby={error ? "media-error-edit" : undefined}
                      onChange={(e) => setVideo(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void action("/video", "PATCH", { video })}
                  >
                    Save video link
                  </button>
                  <p>External text link only. No upload or embed.</p>
                </fieldset>
              ) : (
                data.videoUrl && (
                  <p>
                    <a href={data.videoUrl} rel="nofollow noopener noreferrer">
                      Video link
                    </a>
                  </p>
                )
              )}
              {mode === "summary" && (
                <p>
                  Checklist: every attached image needs saved alt text before
                  submission.{" "}
                  {data.images.some((i) => !i.altText.trim())
                    ? "Alt text is missing. Return to Media."
                    : "Image alt text is complete."}
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
