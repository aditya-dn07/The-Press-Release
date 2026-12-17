"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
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
    [mediaDirty, setMediaDirty] = useState(false),
    [mediaReady, setMediaReady] = useState(false),
    [mediaBusy, setMediaBusy] = useState(false),
    [missingAlt, setMissingAlt] = useState(false),
    [busy, setBusy] = useState(false),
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
      body: d.body,
      byline: d.byline,
      location: d.location,
      seoTitle: d.seoTitle,
      seoDescription: d.seoDescription,
      boilerplate: d.boilerplate,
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
    if (value === step || mediaBusy) return;
    if (
      mediaDirty &&
      !window.confirm("You have unsaved media changes. Leave this step?")
    )
      return;
    setMediaReady(false);
    setStep(value);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (
      step !== 6 ||
      !owner ||
      locked ||
      !consent.every(Boolean) ||
      initial.organisationStatus !== "verified" ||
      mediaDirty ||
      !mediaReady ||
      missingAlt
    )
      return;
    if (dirty && !(await save())) return;
    if (saving.current || conflict) return;
    setBusy(true);
    setMessage("Submitting");
    try {
      const action =
          draft.status === "ChangesRequested" ? "resubmit" : "submit",
        result = await request<Draft>(
          "client/releases/" + draft.id + "/" + action,
          "POST",
          { revision: revision.current, declarations: consent },
        );
      setDraft((d) => ({ ...d, ...result }));
      revision.current = result.revision;
      setDirty(false);
      setMessage("Server confirmed " + result.status);
    } catch (e) {
      const error = e as ApiError;
      setFields(error.fields ?? {});
      if (error.code === "stale_revision") setConflict(true);
      setMessage(error.message);
    } finally {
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
      "aria-describedby": fields[key] ? key + "-error" : undefined,
      "aria-invalid": !!fields[key],
    };
    return (
      <div>
        <label htmlFor={key}>{label}</label>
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
    return (
      <div>
        <label htmlFor={key}>{label}</label>
        <select
          id={key}
          value={draft[key] ?? ""}
          disabled={locked}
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
      {Object.keys(fields).length > 0 && (
        <div role="alert" aria-label="Release validation errors">
          <p>Check these fields:</p>
          <ul>
            {Object.entries(fields).map(([name, text]) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => {
                    const key = name.split(".")[0];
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
      <form onSubmit={submit}>
        {step === 0 && (
          <>
            {field("title", "Headline", limits.headline)}
            {field("summary", "Summary", limits.summary, true)}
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
            <div className="reader-row story-tools" role="group" aria-label="Story formatting">
              {[
                ["Heading","## ",""],["Subheading","### ",""],["Bold","**","**"],["Italic","*","*"],
                ["Bullet list","- ",""],["Numbered list","1. ",""],["Quote","> ","\n> — Source"],["Link","[","](https://example.org)"],
              ].map(([name,prefix,suffix])=><button type="button" key={name} disabled={locked||mediaBusy} onClick={()=>{
                const field=document.getElementById("body") as HTMLTextAreaElement;
                const {selectionStart:a,selectionEnd:b,value}=field;
                const selection=value.slice(a,b)||"Text";
                const block=["Heading","Subheading","Bullet list","Numbered list","Quote"].includes(name);
                const before=value.slice(0,a)+(block&&a&&!value.slice(0,a).endsWith("\n\n")?"\n\n":"");
                const selected=block?selection.split("\n").map((line,i)=>(name==="Numbered list"?(i+1)+". ":prefix)+line).join("\n"):prefix+selection;
                const body=before+selected+suffix+(block&&b<value.length?"\n\n":"")+value.slice(b);
                if(body.length>limits.bodyCharacters){setMessage("Formatting would exceed the story limit.");return;}
                update("body",body);requestAnimationFrame(()=>{field.focus();field.setSelectionRange(before.length+prefix.length,before.length+selected.length);});
              }}>{name}</button>)}
            </div>
            {field("body", "Story body", limits.bodyCharacters, true)}
            <p>
              {wordCount(draft.body)} words. Use paragraphs, **bold**, *italic*,
              ## headings, ### subheadings, lists and &gt; quotes with an
              attribution line. Links: https or mailto only. No HTML or images.
            </p>
            <p aria-live="polite">{draft.body.split(/[.!?]+/).some(sentence=>wordCount(sentence)>30)?"Consider splitting sentences longer than 30 words.":wordCount(draft.body)>limits.bodyMax?"Shorten the story to fit the word limit.":wordCount(draft.body)<limits.bodyMin?"Add detail about who, what, where and when.":"The story is within the word limit."}</p>
            {select("contactId", "Company contact", contacts)}
            {field(
              "boilerplate",
              "Company boilerplate",
              limits.boilerplate,
              true,
            )}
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
                    {key === "industries"
                      ? "Industries (one to three)"
                      : "Topics (up to five)"}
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
            <p>{wordCount(draft.body)} words · {draft.company}</p>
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
              onValidated={mediaValidated}
            />
            <SharePreview key={draft.id} id={draft.id} heading={4}/>
            {initial.organisationStatus !== "verified" && (
              <p role="note">
                Only Verified organisations can submit. You can save and edit
                this draft while verification is pending.
              </p>
            )}
            <fieldset disabled={locked || !owner || busy}>
              <legend>Required declarations</legend>
              {declarations.map((text, i) => (
                <label key={text}>
                  <input
                    type="checkbox"
                    checked={consent[i]}
                    onChange={(e) =>
                      setConsent((c) =>
                        c.map((v, n) => (n === i ? e.target.checked : v)),
                      )
                    }
                  />
                  {text}
                </label>
              ))}
            </fieldset>
            <p>{fields.declarations}</p>
            {owner && !locked && (
              <button
                type="submit"
                disabled={
                  busy ||
                  conflict ||
                  !mediaReady ||
                  missingAlt ||
                  mediaDirty ||
                  initial.organisationStatus !== "verified" ||
                  !consent.every(Boolean)
                }
              >
                {draft.status === "ChangesRequested"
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
            disabled={busy || conflict || locked}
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
