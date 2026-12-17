"use client";
import SharePreview from "./SharePreview";
import ReleaseMedia from "./ReleaseMedia";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ReleaseDate } from "./ReleaseNavigation";
import { request } from "@/lib/reader-client";
import { type Draft, statuses, statusLabel, editable } from "@/lib/releases";
export function NewRelease() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <section>
      <h2>Create a release draft</h2>
      <p>
        You can save incomplete drafts. Submission requires a Verified
        organisation.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await request<Draft>("client/releases", "POST", {});
            window.location.assign("/publisher/releases/" + r.id + "/edit");
          } catch {
            setMessage("Draft could not be created. Please retry.");
            setBusy(false);
          }
        }}
      >
        Create draft
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
export function ReleaseList({ query }: { query: string }) {
  const [data, setData] = useState<{ items: Draft[]; next: string | null }>(),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void request<{ items: Draft[]; next: string | null }>(
      "client/releases" + (query ? "?" + query : ""),
    )
      .then((d) => {
        if (active) setData(d);
      })
      .catch(() => {
        if (active) setError("Releases unavailable. Reload to retry.");
      });
    return () => {
      active = false;
    };
  }, [query]);
  return (
    <section>
      <h2>Organisation releases</h2>
      <p>
        <Link prefetch={false} href="/publisher/releases/new">
          New release
        </Link>
      </p>
      <form action="/publisher/releases">
        <label>
          Headline search
          <input
            name="q"
            defaultValue={new URLSearchParams(query).get("q") ?? ""}
          />
        </label>
        <label>
          Status filter
          <select
            name="status"
            defaultValue={new URLSearchParams(query).get("status") ?? ""}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {statusLabel[s]}
              </option>
            ))}
          </select>
        </label>
        <button>Filter releases</button>
      </form>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Loading releases…</p>
      ) : (
        <>
          {!data.items.length && <p>No releases match these filters.</p>}
          <ul>
            {data.items.map((r) => (
              <li key={r.id}>
                <Link prefetch={false} href={"/publisher/releases/" + r.id}>
                  {r.title || "Untitled release"}
                </Link>{" "}
                · {statusLabel[r.status]}
              </li>
            ))}
          </ul>
          {data.next && (
            <Link
              prefetch={false}
              href={
                "/publisher/releases?" +
                new URLSearchParams({
                  ...Object.fromEntries(new URLSearchParams(query)),
                  page: data.next,
                })
              }
            >
              Next page
            </Link>
          )}
        </>
      )}
    </section>
  );
}
export function ReleaseStatus({ initial }: { initial: Draft }) {
  const [draft, setDraft] = useState(initial),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function action(name: string, method = "POST") {
    setBusy(true);
    setMessage("Applying action…");
    try {
      const r = await request<Draft>(
        "client/releases/" + draft.id + (name ? "/" + name : ""),
        method,
        name === "duplicate" ? {} : { revision: draft.revision },
      );
      if (method === "DELETE") window.location.assign("/publisher/releases");
      else if (name === "duplicate")
        window.location.assign("/publisher/releases/" + r.id + "/edit");
      else {
        setDraft((d) => ({ ...d, ...r }));
        setMessage("Server confirmed " + r.status);
      }
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h2>{draft.title || "Untitled release"}</h2>
      <p>Status: {statusLabel[draft.status]}</p>
      <p><Link prefetch={false} href={'/publisher/releases/'+draft.id+'/report'}>Publication report</Link></p>
      <p role="status">{message}</p>
      <p>
        <Link
          prefetch={false}
          href={"/publisher/releases/" + draft.id + "/preview"}
        >
          Preview release
        </Link>
      </p>
      {editable(draft.status) && (
        <>
          <p>
            <Link
              prefetch={false}
              href={"/publisher/releases/" + draft.id + "/edit"}
            >
              Edit release
            </Link>
          </p>
        </>
      )}
      <button
        disabled={busy}
        onClick={() => {
          if (
            window.confirm(
              "Duplicate as draft? Images are not copied. Add images to the new draft.",
            )
          )
            void action("duplicate");
        }}
      >
        Duplicate as draft
      </button>
      {draft.role === "client_owner" && (
        <>
          {draft.status === "Submitted" && (
            <button disabled={busy} onClick={() => void action("recall")}>
              Recall to draft
            </button>
          )}
          {draft.status === "Draft" && !draft.versions.length && (
            <button
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Permanently delete this never-submitted draft?",
                  )
                )
                  void action("", "DELETE");
              }}
            >
              Delete draft
            </button>
          )}
        </>
      )}
      <p>Images are not copied. Add images to the new draft.</p>
      <ReleaseMedia id={draft.id} mode="summary" />
      <SharePreview key={draft.id} id={draft.id} />
      <h3>Submitted versions</h3>
      {!!draft.reviews?.length&&<section><h3>Editorial feedback</h3><ol className="review-timeline">{draft.reviews.map(review=><li key={review.id}><p><strong>{review.decision==='changes'?'Changes requested':review.decision==='approve'?'Approved':review.decision==='reject'?'Rejected':'Your response'}</strong> · Version {review.version.number}</p><p className="plain-copy">{review.comment}</p><ReleaseDate value={review.createdAt} includeTime/></li>)}</ol></section>}
      {draft.status==='ChangesRequested'&&draft.role==='client_owner'&&<form className="contact-fields" onSubmit={async e=>{e.preventDefault();setBusy(true);try{await request('client/releases/'+draft.id+'/respond','POST',{comment:new FormData(e.currentTarget).get('comment')});setMessage('Response recorded with the submitted version. Reload to view it.');}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}}><label>Response to editorial feedback<textarea name="comment" required minLength={10} maxLength={2000}/></label><button disabled={busy}>Send review response</button></form>}
      {draft.versions.length ? (
        <ol>
          {draft.versions.map((v) => (
            <li key={v.number}>
              <Link href={'/publisher/releases/'+draft.id+'/versions/'+v.number}>Version {v.number}</Link> ·{" "}
              <ReleaseDate value={v.submittedAt} includeTime />
            </li>
          ))}
        </ol>
      ) : (
        <p>No submitted versions.</p>
      )}
    </section>
  );
}
