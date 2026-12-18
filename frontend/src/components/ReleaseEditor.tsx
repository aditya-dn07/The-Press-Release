"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import RichTextEditor from "./RichTextEditor";
import FieldLabel from "./FieldLabel";
import ArticleContent from "./ArticleContent";
import {applySuggestion, convert, extract, countText, type Rich} from "../../../backend/src/releases/format";
import type {MediaState} from "@/lib/client-media";
import { showSubmittedRelease } from "./SubmissionNotice";
import SharePreview from "./SharePreview";
import ReleaseMedia from "./ReleaseMedia";
import { request, ApiError } from "@/lib/reader-client";
import {
  type Draft,
  type Options,
  limits,
  wordCount,
  localTime,
  declarations,
  editable,
} from "@/lib/releases";
const steps = [
  "Basics",
  "Story",
  "Media",
  "Classification",
  "Distribution",
  "SEO and sharing",
  "Preview and submit",
];
export default function ReleaseEditor({ initial, preview = false }: { initial: Draft; preview?: boolean }) {
  const [draft, setDraft] = useState<Draft>({
      ...initial,
      requestedLocal: localTime(initial.requestedAt),
    }),
    [step, setStep] = useState(preview && editable(initial.status) ? 6 : 0),
    [options, setOptions] = useState<Options>(),
    [contacts, setContacts] = useState<{ id: string; name: string }[]>([]),
    [message, setMessage] = useState("Saved"),
    [fields, setFields] = useState<Record<string, string>>({}),
    [dirty, setDirty] = useState(false),
    [media,setMedia]=useState<MediaState>(),
    [mediaDirty, setMediaDirty] = useState(false),
    [mediaReady, setMediaReady] = useState(false),
    [mediaBusy, setMediaBusy] = useState(false),
    [missingAlt, setMissingAlt] = useState(false),
    [busy, setBusy] = useState(false),
    [submitting, setSubmitting] = useState(false),
    [submitError, setSubmitError] = useState(""),
    [conflict, setConflict] = useState(false),
    [consent, setConsent] = useState([false, false, false, false]);
  const heading = useRef<HTMLHeadingElement>(null),
    current = useRef(draft),
    saving = useRef(false),
    revision = useRef(initial.revision),
    changeNumber = useRef(0),
    failed = useRef(false);
  const locked = !editable(draft.status),
    owner = initial.role === "client_owner";
  const words=draft.bodyRich?countText(draft.body):wordCount(draft.body);
  const incomplete:{step:number;label:string;hint?:string}[]=[];
  if(!draft.title.trim())incomplete.push({step:0,label:"Add a headline"});
  if(words<limits.bodyMin||words>limits.bodyMax)incomplete.push({
    step:1,label:`Edit Story to contain ${limits.bodyMin}–${limits.bodyMax} words`,
    hint:words<limits.bodyMin
      ? `Your story has ${words} words. Add ${limits.bodyMin-words} more to reach ${limits.bodyMin}.`
      : `Your story has ${words} words. Remove ${words-limits.bodyMax} to stay within ${limits.bodyMax}.`,
  });
  if(!draft.contactId)incomplete.push({step:1,label:"Select a company contact"});
  if(!draft.industries.length||draft.industries.length>limits.industries)incomplete.push({step:3,label:"Choose one to three industries"});
  if(!draft.region)incomplete.push({step:3,label:"Choose a New Zealand region"});
  if(mediaReady&&missingAlt)incomplete.push({step:2,label:"Save alt text for each image"});
  current.current = draft;
  useEffect(() => {
    void Promise.all([
      request<Options>("client/releases/options"),
      request<{ items: { id: string; name: string }[] }>("client/contacts"),
    ])
      .then(([o, c]) => {
        setOptions(o);
        setContacts(c.items);
      })
      .catch(() => setMessage("Editor options unavailable. Reload to retry."));
  }, []);
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  useEffect(() => {
    if (!dirty && !mediaDirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, mediaDirty]);
  useEffect(() => {
    if (!dirty && !mediaDirty) return;
    const warn = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (
        a &&
        !window.confirm("You have unsaved changes. Leave without saving?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("click", warn, true);
    return () => document.removeEventListener("click", warn, true);
  }, [dirty, mediaDirty]);
  useEffect(()=>{
    if(step!==1)return;
    let active=true;
    void request<MediaState>("client/releases/"+initial.id+"/media")
      .then(data=>{if(active)setMedia(data);})
      .catch(()=>{if(active)setMessage("Images unavailable. Return to Media to retry.");});
    return ()=>{active=false;};
  },[step,initial.id]);
  function changeRich(key:"body"|"boilerplate",text:string,rich:Rich){
    failed.current=false;
    changeNumber.current++;
    setDraft(d=>({...d,[key]:text,[key+"Rich"]:rich}));
    setDirty(true);setMessage("Unsaved changes");
  }
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    failed.current = false;
    changeNumber.current++;
    setDraft((d) => ({ ...d, [key]: value }));
    setDirty(true);
    setMessage("Unsaved changes");
  }
  async function save() {
    if (saving.current || conflict || locked) return false;
    saving.current = true;
    setBusy(true);
    setMessage("Saving");
    setFields({});
    const d = current.current,
      number = changeNumber.current;
    const body = {
      revision: revision.current,
      title: d.title,
      summary: d.summary,
      ...(d.bodyRich?{bodyRich:d.bodyRich}:{body:d.body}),
      byline: d.byline,
      location: d.location,
      seoTitle: d.seoTitle,
      seoDescription: d.seoDescription,
      ...(d.boilerplateRich?{boilerplateRich:d.boilerplateRich}:{boilerplate:d.boilerplate}),
      contactId: d.contactId,
      industries: d.industries,
      region: d.region,
      city: d.city,
      topics: d.topics,
      tags: d.tags,
      requestedLocal: d.requestedLocal || null,
      ...(d.title && !initial.title && d.slug === initial.slug
        ? {}
        : { slug: d.slug }),
    };
    try {
      const result = await request<Draft>(
        "client/releases/" + d.id,
        "PATCH",
        body,
      );
      revision.current = result.revision;
      const url = "/publisher/releases/" + result.slug + "/edit";
      if (window.location.pathname !== url) window.history.replaceState(null, "", url);
      setDraft((previous) =>
        changeNumber.current === number
          ? {
              ...previous,
              ...result,
              requestedLocal: previous.requestedLocal,
            }
          : {
              ...previous,
              revision: result.revision,
              slug: previous.slug === d.slug ? result.slug : previous.slug,
            },
      );
      setDirty(changeNumber.current !== number);
      setMessage(
        changeNumber.current === number
          ? mediaDirty
            ? "Saved text. Media changes still need saving."
            : "Saved"
          : "Unsaved changes",
      );
      return true;
    } catch (e) {
      failed.current = true;
      const error = e as ApiError;
      setFields(error.fields ?? {});
      if (error.code === "stale_revision") setConflict(true);
      setMessage(
        error.code === "stale_revision"
          ? "Conflict: another member saved this draft. Your local text is preserved."
          : "Save failed. Your local text is preserved. Retry Save draft.",
      );
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!dirty || busy || conflict || locked || failed.current) return;
    const timer = setTimeout(() => {
      void save();
    }, 1800);
    return () => clearTimeout(timer);
  });
  const mediaValidated = useCallback((missing: boolean | null) => {
    setMediaReady(missing !== null);
    setMissingAlt(missing === true);
  }, []);
  async function beforeMedia() {
    if (saving.current || conflict || locked) return null;
    if (dirty && !(await save())) return null;
    saving.current = true;
    setBusy(true);
    setMediaBusy(true);
    setMessage("Saving media");
    return revision.current;
  }
  function afterMedia(value?: number, error?: ApiError) {
    setMediaBusy(false);
    saving.current = false;
    setBusy(false);
    if (value !== undefined) {
      revision.current = value;
      setDraft((d) => ({ ...d, revision: value }));
      setMessage("Saved");
    }
    if (error) {
      if (error.code === "stale_revision") setConflict(true);
      setMessage(
        error.code === "stale_revision"
          ? "Conflict: reload before more changes. Your local text is preserved."
          : "Media save failed. Your local text is preserved.",
      );
    }
  }
  function changeStep(value: number) {
    if (value === step || mediaBusy || submitting) return;
    if (
      mediaDirty &&
      !window.confirm("You have unsaved media changes. Leave this step?")
    )
      return;
    setMediaReady(false);
    setSubmitError("");
    if (step === 6) setConsent(consent.map(() => false));
    setStep(value);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (
      step !== 6 ||
      busy || submitting || conflict || incomplete.length > 0 ||
      !owner ||
      locked ||
      !consent.every(Boolean) ||
      initial.organisationStatus !== "verified" ||
      mediaDirty ||
      !mediaReady ||
      missingAlt
    )
      return;
    setSubmitting(true);
    setSubmitError("");
    try {
      if (dirty && !(await save())) {
        setSubmitting(false);
        setSubmitError("Save your changes before submitting. Check the highlighted fields and try again.");
        return;
      }
      setBusy(true);
      setFields({});
      setMessage("Submitting");
      const action =
          draft.status === "ChangesRequested" ? "resubmit" : "submit",
        result = await request<Draft>(
          "client/releases/" + draft.id + "/" + action,
          "POST",
          { revision: revision.current, declarations: consent },
        );
      if (result?.id !== draft.id || result.status !== (action === "submit" ? "Submitted" : "Resubmitted"))
        throw new Error("Unconfirmed submission");
      revision.current = result.revision;
      setDirty(false);
      setMessage("Your article has been sent for review. Opening Releases…");
      showSubmittedRelease(result);
    } catch (e) {
      const error = e instanceof ApiError ? e : undefined;
      setFields(error?.fields ?? {});
      if (error?.code === "stale_revision") setConflict(true);
      const reason = error && error.status < 500
        ? Object.values(error.fields ?? {}).join(" ") || error.message
        : "Could not confirm submission. Check Releases before trying again.";
      setMessage(reason);
      setSubmitError(reason);
      setSubmitting(false);
      setBusy(false);
    }
  }
  function field(
    key:
      | "title"
      | "summary"
      | "body"
      | "byline"
      | "location"
      | "seoTitle"
      | "seoDescription"
      | "boilerplate"
      | "slug"
      | "requestedLocal",
    label: string,
    max?: number,
    multiline = false,
  ) {
    const props = {
      id: key,
      name: key,
      value: draft[key] ?? "",
      maxLength: max,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => update(key, e.target.value),
      disabled: locked || mediaBusy || (key === "slug" && draft.slugLocked),
      "aria-required": key === "title" || undefined,
      "aria-describedby": fields[key] ? key + "-error" : undefined,
      "aria-invalid": !!fields[key],
    };
    return (
      <div>
        <label htmlFor={key}><FieldLabel required={key === "title"}>{label}</FieldLabel></label>
        {multiline ? (
          <textarea {...props} rows={key === "body" ? 14 : 4} />
        ) : (
          <input
            {...props}
            type={key === "requestedLocal" ? "datetime-local" : "text"}
          />
        )}
        <span id={key + "-error"}>{fields[key]}</span>
      </div>
    );
  }
  function select(
    key: "region" | "city" | "contactId",
    label: string,
    items: { id: string; name: string }[],
  ) {
    const required = key !== "city";
    return (
      <div>
        <label htmlFor={key}><FieldLabel required={required}>{label}</FieldLabel></label>
        <select
          id={key}
          value={draft[key] ?? ""}
          disabled={locked}
          aria-required={required || undefined}
          aria-describedby={fields[key] ? key + "-error" : undefined}
          aria-invalid={!!fields[key]}
          onChange={(e) => {
            update(key, e.target.value || null);
            if (key === "region") update("city", null);
          }}
        >
          <option value="">Select {label.toLowerCase()}</option>
          {items.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <span id={key + "-error"}>{fields[key]}</span>
      </div>
    );
  }
  return (
    <section className="release-editor">
      <h2>Release editor</h2>
      <p>
        {limits.bodyMin} to {limits.bodyMax} words ·{" "}
        {limits.drafts} drafts · {limits.submissions} submissions per rolling 24
        hours.
      </p>
      <p role="status" aria-live="polite">
        {message}
      </p>
      {locked && <p>This release is {draft.status} and editing is locked.</p>}
      {!locked&&step!==6&&<div className="release-next">
        <div><strong>{draft.status==="ChangesRequested"?"Changes requested":"Draft"} · Awaiting submission</strong>
          <p>{owner?"Saving keeps your edits private. Check your preview and confirm the declarations to send this version to the review queue.":"You can edit this draft. The organisation owner must send it for review."}</p>
        </div>
        {owner&&<button type="button" disabled={mediaBusy} onClick={()=>{changeStep(6);heading.current?.focus();}}>
          {draft.status==="ChangesRequested"?"Preview and resubmit":"Preview and submit"}
        </button>}
      </div>}
      {Object.keys(fields).length > 0 && (
        <div role="alert" aria-label="Release validation errors">
          <p>Check these fields:</p>
          <ul>
            {Object.entries(fields).map(([name, text]) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => {
                    const key = name.split(".")[0].replace(/Rich$/,"");
                    changeStep(
                      (
                        {
                          media: 2,
                          body: 1,
                          contactId: 1,
                          boilerplate: 1,
                          industries: 3,
                          region: 3,
                          city: 3,
                          topics: 3,
                          tags: 3,
                          slug: 5,
                          seoTitle: 5,
                          seoDescription: 5,
                          declarations: 6,
                        } as Record<string, number>
                      )[key] ?? 0,
                    );
                    setTimeout(() => {
                      document.getElementById(key)?.focus();
                    }, 0);
                  }}
                >
                  {name}: {text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {conflict && (
        <div role="alert">
          <p>
            Conflict. Your unsaved text remains below. Copy it before loading
            the server version.
          </p>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "Discard your local text and load the server version?",
                )
              )
                window.location.reload();
            }}
          >
            Load server version
          </button>
        </div>
      )}
      {mediaDirty && (
        <p role="note">
          Unsaved media changes: save them in the Media step before leaving.
        </p>
      )}
      <nav aria-label="Editor steps">
        {steps.map((s, i) => (
          <button
            type="button"
            key={s}
            aria-current={step === i ? "step" : undefined}
            onClick={() => {
              changeStep(i);
              heading.current?.focus();
            }}
          >
            {i + 1}. {s}
          </button>
        ))}
      </nav>
      <h3 ref={heading} tabIndex={-1}>
        {step + 1}. {steps[step]}
      </h3>
      <form onSubmit={submit} aria-busy={submitting}>
        {step === 0 && (
          <>
            {field("title", "Headline", limits.headline)}
            {field("summary", "Summary", limits.summary, true)}
            {!locked&&draft.body.trim()&&<button type="button" onClick={()=>{
              const copy=draft.bodyRich?draft.body:extract(convert(draft.body,true));
              update("summary",copy.replace(/\s+/g," ").trim().slice(0,limits.summary));
            }}>Use story opening as summary</button>}
            <ReleaseMedia id={draft.id} mode="featured" headline={draft.title} onMedia={setMedia}
              locked={locked||busy||conflict} before={beforeMedia} after={afterMedia}
              manage={locked?undefined:()=>{changeStep(2);heading.current?.focus();}}/>
            {field("byline", "Byline", limits.byline)}
            {field("location", "Location line", limits.location)}
            {field(
              "requestedLocal",
              "Requested release time (Pacific/Auckland)",
            )}
            <p>
              Advisory only. Editors decide; this does not schedule publication.
              Language: en-NZ. Type: press release.
            </p>
          </>
        )}
        {step === 1 && (
          <>
            {draft.status==="ChangesRequested"&&initial.reviews?.filter(r=>r.suggestion&&r.version.number===draft.versions[0]?.number).map(r=>{
              const proposed=applySuggestion(draft.bodyRich??convert(draft.body,true),r.suggestion!);
              return <aside className="notice" key={r.id}><h4>Suggested edit · Version {r.version.number}</h4>
                <p>{r.comment}</p><p><del>{r.suggestion!.quote}</del> → <ins>{r.suggestion!.replacement}</ins></p>
                {proposed?<button type="button" disabled={mediaBusy||conflict} onClick={()=>changeRich("body",extract(proposed),proposed)}>Apply suggestion to draft</button>:
                  <p>The quoted passage has changed. Review your current wording before resubmitting.</p>}</aside>;
            })}
            <RichTextEditor id="body" label="Story body" required profile="story" limit={limits.bodyCharacters} images={media?.images}
              disabled={locked||mediaBusy} text={draft.body} value={draft.bodyRich} error={fields.body??fields.bodyRich}
              onChange={(text,rich)=>changeRich("body",text,rich)}/>
            {select("contactId", "Company contact", contacts)}
            <RichTextEditor id="boilerplate" label="Company boilerplate" profile="light" limit={limits.boilerplate}
              disabled={locked||mediaBusy} text={draft.boilerplate} value={draft.boilerplateRich} error={fields.boilerplate??fields.boilerplateRich}
              onChange={(text,rich)=>changeRich("boilerplate",text,rich)}/>
            <p>Contact and boilerplate stay private.</p>
          </>
        )}
        {step === 2 && (
          <ReleaseMedia
            id={draft.id}
            locked={locked || busy || conflict}
            before={beforeMedia}
            after={afterMedia}
            onDirty={setMediaDirty}
              onMedia={setMedia}
            onValidated={mediaValidated}
          />
        )}
        {step === 3 &&
          (!options ? (
            <p>Loading classification…</p>
          ) : (
            <>
              {(["industries", "topics"] as const).map((key) => (
                <fieldset
                  id={key}
                  tabIndex={-1}
                  key={key}
                  aria-describedby={fields[key] ? key + "-error" : undefined}
                >
                  <legend>
                    <FieldLabel required={key === "industries"}>{key === "industries"
                      ? "Industries (one to three)"
                      : "Topics (up to five)"}</FieldLabel>
                  </legend>
                  {options[key].map((o) => (
                    <label key={o.id}>
                      <input
                        type="checkbox"
                        checked={draft[key].includes(o.id)}
                        disabled={locked}
                        onChange={(e) =>
                          update(
                            key,
                            e.target.checked
                              ? [...draft[key], o.id]
                              : draft[key].filter((id) => id !== o.id),
                          )
                        }
                      />
                      {o.name}
                    </label>
                  ))}
                  <span id={key + "-error"}>{fields[key]}</span>
                </fieldset>
              ))}
              {select("region", "Region", options.regions)}
              {select(
                "city",
                "City",
                options.cities.filter((c) => c.regionId === draft.region),
              )}
              <label>
                Tags (comma separated, up to ten)
                <input
                  id="tags"
                  aria-describedby={fields.tags ? "tags-error" : undefined}
                  value={draft.tags.join(",")}
                  disabled={locked}
                  onChange={(e) =>
                    update(
                      "tags",
                      e.target.value.split(",").map((v) => v.trim()),
                    )
                  }
                />
              </label>
              <div className="reader-row">{options.tags.filter(t=>!draft.tags.includes(t.slug)&&t.slug.length<=30).map(t=>
                <button key={t.slug} type="button" disabled={locked||draft.tags.filter(Boolean).length>=10}
                  onClick={()=>update("tags",[...draft.tags.filter(Boolean),t.slug])}>Add {t.name}</button>)}</div>
              <p id="tags-error">{fields.tags}</p>
            </>
          ))}
        {step === 4 && (
          <p>
            Owned-site publishing only: The Press Release website, company
            newsroom and RSS. Submission goes to editorial review; publication
            is not guaranteed.
          </p>
        )}
        {step === 5 && (
          <>
            {field("slug", "Slug", 120)}
            {draft.slugLocked && <p>Slug locked after first submission.</p>}
            {field("seoTitle", "SEO title", limits.seoTitle)}
            {field(
              "seoDescription",
              "SEO description",
              limits.seoDescription,
              true,
            )}
            <ReleaseMedia
              id={draft.id}
              mode="social"
                onMedia={setMedia}
              locked={locked || busy || conflict}
              before={beforeMedia}
              after={afterMedia}
              onValidated={mediaValidated}
            />
          </>
        )}
        {step === 6 && (
          <>
            <h4>{draft.title || "Untitled release"}</h4>
            <p>{words} words · {draft.company}</p>
            {!owner&&!locked&&incomplete.length>0&&<div className="release-next">
              <div><strong>Complete before submission</strong>
                <ul>{incomplete.map(item=><li key={item.label}>
                  <button type="button" onClick={()=>changeStep(item.step)}>{item.label}</button>
                </li>)}</ul>
              </div>
            </div>}
            {mediaReady&&media&&<details className="rich-preview"><summary>Preview current story</summary>
              <ArticleContent title={draft.title||"Untitled release"} summary={draft.summary} body={draft.body} bodyRich={draft.bodyRich} media={media}/>
            </details>}
            {editable(draft.status) && (owner
              ? <p>Review the saved article and confirm all four declarations. Saving a draft alone does not send it to the review queue.</p>
              : <p>Only the publisher owner can submit this article for review.</p>)}
            <p>
              <Link
                prefetch={false}
                href={"/publisher/releases/" + draft.slug + "/preview"}
              >
                Open authenticated preview
              </Link>
            </p>
            <ReleaseMedia
              id={draft.id}
              mode="summary"
              onMedia={setMedia}
              onValidated={mediaValidated}
            />
            <SharePreview key={draft.id} id={draft.id} heading={4}/>
            {initial.organisationStatus !== "verified" && (
              <p role="note">
                Only Verified organisations can submit. You can save and edit
                this draft while verification is pending.
              </p>
            )}
            <fieldset disabled={locked || !owner || busy || submitting}>
              <legend>Required declarations</legend>
              {declarations.map((text, i) => (
                <label key={text}>
                  <input
                    type="checkbox"
                    aria-required="true"
                    checked={consent[i]}
                    onChange={(e) =>
                      setConsent((c) =>
                        c.map((v, n) => (n === i ? e.target.checked : v)),
                      )
                    }
                  />
                  <FieldLabel>{text}</FieldLabel>
                </label>
              ))}
            </fieldset>
            {owner&&!locked&&<p>{consent.filter(Boolean).length} of {declarations.length} declarations confirmed.</p>}
            <p>{fields.declarations}</p>
            {owner&&!locked&&<div id="submission-help" aria-live="polite">
              {incomplete.length>0&&<div className="submission-blocked">
                <strong>Not ready to submit</strong>
                {incomplete.map(item=><p key={item.label}>
                  {item.hint&&<>{item.hint} </>}
                  <button type="button" onClick={()=>changeStep(item.step)}>{item.label}</button>
                </p>)}
              </div>}
              {submitting&&<p>Submitting your article… Releases will open once the server confirms.</p>}
              {submitError&&<p role="alert" className="submission-blocked">{submitError} <Link href="/publisher/releases">Check Releases</Link></p>}
            </div>}
            {owner && !locked && (
              <button
                type="submit"
                aria-describedby="submission-help"
                disabled={
                  busy || submitting || incomplete.length > 0 ||
                  conflict ||
                  !mediaReady ||
                  missingAlt ||
                  mediaDirty ||
                  initial.organisationStatus !== "verified" ||
                  !consent.every(Boolean)
                }
              >
                {submitting ? "Submitting…" : draft.status === "ChangesRequested"
                  ? "Resubmit"
                  : "Submit for review"}
              </button>
            )}
          </>
        )}
        <p>
          <button
            type="button"
            onClick={() => void save()}
            disabled={busy || submitting || conflict || locked}
          >
            Save draft
          </button>
          {step > 0 && (
            <button type="button" onClick={() => changeStep(step - 1)}>
              Previous step
            </button>
          )}
          {step < 6 && (
            <button type="button" onClick={() => changeStep(step + 1)}>
              Next step
            </button>
          )}
        </p>
      </form>
      <p>
        <Link prefetch={false} href={"/publisher/releases/" + draft.slug}>
          Release status and versions
        </Link>
      </p>
    </section>
  );
}
