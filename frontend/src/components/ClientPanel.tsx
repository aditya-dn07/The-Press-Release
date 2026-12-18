"use client";
import { useCallback, useEffect, useState } from "react";
import RichTextEditor,{formRich} from "./RichTextEditor";
import Link from "next/link";
import { request } from "@/lib/reader-client";
import { statuses, statusLabel } from "@/lib/releases";
import { ReleaseList } from "./ClientReleases";
import FieldLabel from "@/components/FieldLabel";

type Option = { slug: string; name: string };
type Item = {
  id: string;
  name?: string;
  role?: string;
  email?: string;
  phone?: string | null;
  event?: string;
  template?: string;
  createdAt?: string;
  readAt?: string | null;
  state?: string;
};
type Member = {
  userId: string;
  role: string;
  user: { name: string; email: string };
};
type Invite = {
  id: string;
  email: string;
  expiresAt: string;
  revokedAt: string | null;
  consumedAt: string | null;
};
type History = {
  previousStatus: string;
  status: string;
  rejectionReason: string | null;
  decidedAt: string;
};
type Data = {
  name?: string;
  legalName?: string | null;
  website?: string | null;
  industry?: string | null;
  region?: string | null;
  verificationStatus?: string;
  status?: string;
  role?: string;
  memberCount?: number;
  releaseCounts?: Record<string, number>;
  items?: Item[];
  boilerplate?: string;
  boilerplateRich?: import("@/lib/releases").Draft["bodyRich"];
  history?: History[];
  rejectionReason?: string | null;
  description?: string;
  socialLinks?: string[];
  slug?: string;
  active?: boolean;
  moderated?: boolean;
  slugLocked?: boolean;
  unread?: number;
};
const statusLabels: Record<string, string> = {
  unverified: "Unverified",
  pending_verification: "Pending",
  verified: "Verified",
  denied: "Rejected",
  suspended: "Suspended",
};
function Field({
  name,
  label,
  type = "text",
  required = false,
  value,
  max = 200,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  value?: string | null;
  max?: number;
}) {
  return (
    <label>
      <FieldLabel required={required}>{label}</FieldLabel>
      <input
        name={name}
        type={type}
        required={required}
        maxLength={max}
        defaultValue={value ?? ""}
      />
    </label>
  );
}
export default function ClientPanel({ mode }: { mode: string }) {
  const [data, setData] = useState<Data>({}),
    [options, setOptions] = useState<{
      industries: Option[];
      regions: Option[];
    }>({ industries: [], regions: [] });
  const [terms, setTerms] = useState(""),
    [members, setMembers] = useState<Member[]>([]),
    [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [editing, setEditing] = useState<Item | null>(null),
    [identityChanged, setIdentityChanged] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    setIdentityChanged(false);
    try {
      if (mode === "start") {
        const [o, t] = await Promise.all([
          request<typeof options>("client/options"),
          request<{ wording: string }>("client/terms"),
        ]);
        setOptions(o);
        setTerms(t.wording);
      } else if (mode === "team") {
        const [m, i] = await Promise.all([
          request<Member[]>("client/team"),
          request<Invite[]>("client/invitations"),
        ]);
        setMembers(m);
        setInvites(i);
      } else {
        setData(await request<Data>("client/" + mode));
        if (mode === "organisation")
          setOptions(await request("client/options"));
      }
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [mode]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);
  async function action(fn: () => Promise<unknown>) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
      await load();
      setMessage("Changes saved.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <p role="status">Loading…</p>;
  const status = data.verificationStatus ?? data.status;
  function checkIdentityChange(event: React.FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget);
    const websiteChanged = String(form.get("website") ?? "").trim() !== (data.website ?? "");
    setIdentityChanged(websiteChanged || (mode === "organisation" && (
      String(form.get("name") ?? "").trim() !== (data.name ?? "") ||
      String(form.get("legalName") ?? "").trim() !== (data.legalName ?? "")
    )));
  }
  const submit = (
    e: React.FormEvent<HTMLFormElement>,
    fn: (f: FormData) => Promise<unknown>,
  ) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void action(() => fn(f));
  };
  return (
    <section>
      <h2>
        {mode === "start"
          ? "Organisation setup"
          : mode[0].toUpperCase() + mode.slice(1)}
      </h2>
      <p role="status" aria-live="polite">
        {message}
      </p>
      {message && <button onClick={() => void load()}>Reload</button>}
      {status && (
        <p className="client-status">
          Verification · <strong>{statusLabels[status] ?? status}</strong>
        </p>
      )}
      {(mode === "start" || mode === "organisation") && (
        <form
          className="contact-fields"
          onChange={data.verificationStatus === "verified" ? checkIdentityChange : undefined}
          onSubmit={(e) =>
            submit(e, async (f) => {
              const p = {
                name: String(f.get("name")),
                legalName: String(f.get("legalName")) || null,
                website: String(f.get("website")) || null,
                industry: String(f.get("industry")) || null,
                region: String(f.get("region")) || null,
              };
              if (mode === "start") {
                await request("client/start", "POST", {
                  ...p,
                  acceptTerms: f.get("acceptTerms") === "on",
                });
                location.assign("/publisher");
              } else
                await request("client/organisation", "PATCH", {
                  ...p,
                  confirmReverification: f.get("confirm") === "on",
                });
            })
          }
        >
          <Field name="name" label="Display name" required value={data.name} />
          <Field name="legalName" label="Legal name" value={data.legalName} />
          <Field
            name="website"
            label="Website (https)"
            type="url"
            value={data.website}
            max={500}
          />
          <label>
            Industry
            <select name="industry" defaultValue={data.industry ?? ""}>
              <option value="">Not selected</option>
              {options.industries.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            NZ region
            <select name="region" defaultValue={data.region ?? ""}>
              <option value="">Not selected</option>
              {options.regions.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          {mode === "start" ? (
            <label>
              <span>
                <input name="acceptTerms" type="checkbox" required />
                <FieldLabel>{terms}</FieldLabel>
              </span>
            </label>
          ) : (
            data.verificationStatus === "verified" && (
              <>
                <p>
                  Changing the display name, legal name or website will return
                  verification to Pending and hide the public newsroom.
                </p>
                <label>
                  <span>
                    <input type="checkbox" name="confirm" required={identityChanged} />
                    <FieldLabel required={identityChanged}>I confirm any identity changes and the new verification review.</FieldLabel>
                  </span>
                </label>
              </>
            )
          )}
          <button disabled={busy}>
            {mode === "start" ? "Create organisation" : "Save organisation"}
          </button>
        </form>
      )}
      {mode === "dashboard" && data.releaseCounts && (
        <>
          <p>{data.memberCount} {data.memberCount === 1 ? "member" : "members"}</p>
          {status !== "verified" && <p>Save drafts now. Your organisation must be verified before you can submit a release.</p>}
          <p className="publisher-tools">
            <Link className="editorial-button" href="/publisher/releases/new">New release</Link>
            <Link href="/publisher/releases">All articles ({Object.values(data.releaseCounts).reduce((total,n)=>total+n,0)})</Link>
          </p>
          <ReleaseList query="" preview/>
          <h3>Releases by status</h3>
          <div className="publisher-counts">
            {statuses.map((state) => (
              <Link key={state} prefetch={false} href={"/publisher/releases?status="+state}>
                <span>{statusLabel[state].replace("/", " / ")}</span>
                <strong>{data.releaseCounts?.[state] ?? 0}</strong>
              </Link>
            ))}
          </div>
          {data.role === "client_contributor" && (
            <button
              disabled={busy}
              onClick={() =>
                void action(async () => {
                  await request("client/leave", "POST", {});
                  location.assign("/reader");
                })
              }
            >
              Leave organisation
            </button>
          )}
        </>
      )}
      {mode === "verification" && (
        <>
          <p>{data.rejectionReason}</p>
          <form
            className="contact-fields"
            onSubmit={(e) =>
              submit(e, (f) =>
                request("client/verification", "POST", {
                  statement: f.get("statement"),
                  website: String(f.get("website")) || null,
                  contact: String(f.get("contact")) || undefined,
                }),
              )
            }
          >
            <label>
              <FieldLabel>Authority statement</FieldLabel>
              <textarea name="statement" maxLength={2000} required rows={5} />
            </label>
            <p>
              Describe your role, your authority to represent the organisation
              and how staff can confirm it.
            </p>
            <Field
              name="website"
              label="Verification website (https)"
              type="url"
              max={500}
            />
            <Field
              name="contact"
              label="Optional verification contact"
              max={300}
            />
            <button
              disabled={
                busy || !["unverified", "denied"].includes(data.status ?? "")
              }
            >
              Request verification
            </button>
          </form>
          <h3>Decision history</h3>
          {!data.history?.length ? (
            <p>No decisions yet.</p>
          ) : (
            <ul>
              {data.history.map((h, i) => (
                <li key={i}>
                  {statusLabels[h.status]} ·{" "}
                  {new Date(h.decidedAt).toLocaleString()} {h.rejectionReason}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {mode === "team" && (
        <>
          <h3>Members</h3>
          <ul>
            {members.map((m) => (
              <li key={m.userId} className="reader-row">
                {m.user.name} · {m.user.email} ·{" "}
                {m.role === "client_owner" ? "Owner" : "Contributor"}
                {m.role === "client_contributor" && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void action(() =>
                        request("client/members/" + m.userId, "DELETE", {}),
                      )
                    }
                  >
                    Remove Contributor
                  </button>
                )}
              </li>
            ))}
          </ul>
          <form
            className="contact-fields"
            onSubmit={(e) =>
              submit(e, (f) =>
                request("client/invitations", "POST", {
                  email: f.get("email"),
                }),
              )
            }
          >
            <Field
              name="email"
              label="Contributor email"
              type="email"
              required
              max={254}
            />
            <button disabled={busy}>Invite Contributor</button>
          </form>
          <h3>Pending invitations</h3>
          {!invites.filter((i) => !i.revokedAt && !i.consumedAt).length ? (
            <p>No pending invitations.</p>
          ) : (
            <ul>
              {invites
                .filter((i) => !i.revokedAt && !i.consumedAt)
                .map((i) => (
                  <li key={i.id} className="reader-row">
                    {i.email} · expires {new Date(i.expiresAt).toLocaleString()}
                    <button
                      disabled={busy}
                      onClick={() =>
                        void action(() =>
                          request("client/invitations/" + i.id, "DELETE", {}),
                        )
                      }
                    >
                      Revoke invitation
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </>
      )}
      {mode === "contacts" && (
        <>
          <p>Contact details stay private to your organisation.</p>
          {!data.items?.length ? (
            <p>No contacts yet.</p>
          ) : (
            <ul>
              {data.items.map((c) => (
                <li key={c.id} className="reader-row">
                  {c.name} · {c.role} · {c.email}
                  <button onClick={() => setEditing(c)}>Edit contact</button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void action(() =>
                        request("client/contacts/" + c.id, "DELETE", {}),
                      )
                    }
                  >
                    Remove contact
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            key={editing?.id ?? "new"}
            className="contact-fields"
            onSubmit={(e) =>
              submit(e, async (f) => {
                await request(
                  "client/contacts" + (editing ? "/" + editing.id : ""),
                  editing ? "PATCH" : "POST",
                  {
                    name: f.get("name"),
                    role: f.get("role"),
                    email: f.get("email"),
                    phone: String(f.get("phone")) || null,
                  },
                );
                setEditing(null);
              })
            }
          >
            <Field
              name="name"
              label="Contact name"
              required
              value={editing?.name}
              max={120}
            />
            <Field
              name="role"
              label="Contact role"
              required
              value={editing?.role}
              max={120}
            />
            <Field
              name="email"
              label="Contact email"
              type="email"
              required
              value={editing?.email}
              max={254}
            />
            <Field
              name="phone"
              label="Optional phone"
              value={editing?.phone}
              max={60}
            />
            <button disabled={busy}>
              {editing ? "Save contact" : "Add contact"}
            </button>
            {editing && (
              <button type="button" onClick={() => setEditing(null)}>
                Cancel edit
              </button>
            )}
          </form>
          <form
            className="contact-fields"
            onSubmit={(e) =>
              submit(e, (f) =>
                request("client/boilerplate", "PATCH", { text: f.get("text"),rich:formRich(f,"text") }),
              )
            }
          >
            <RichTextEditor label="Company boilerplate" name="text" text={data.boilerplate??""} profile="light" limit={1500} value={data.boilerplateRich}/>
            <button disabled={busy}>Save boilerplate</button>
          </form>
        </>
      )}
      {mode === "newsroom" && (
        <form
          className="contact-fields"
          onChange={data.status === "verified" ? checkIdentityChange : undefined}
          onSubmit={(e) =>
            submit(e, (f) =>
              request("client/newsroom", "PATCH", {
                description: f.get("description"),
                website: String(f.get("website")) || null,
                socialLinks: String(f.get("socialLinks"))
                  .split(/\n/)
                  .map((s) => s.trim())
                  .filter(Boolean),
                slug: f.get("slug"),
                active: f.get("active") === "on",
                confirmReverification: f.get("confirm") === "on",
              }),
            )
          }
        >
          {data.moderated&&<p role="note" className="notice">Staff have suspended this public newsroom. Contact support for review. Saving settings does not remove that suspension.</p>}
          <label>
            Description
            <textarea
              name="description"
              maxLength={1000}
              rows={5}
              defaultValue={data.description}
            />
          </label>
          <Field
            name="website"
            label="Newsroom website (https)"
            type="url"
            max={500}
            value={data.website}
          />
          <label>
            Social links (one https link per line, up to five)
            <textarea
              name="socialLinks"
              defaultValue={data.socialLinks?.join("\n")}
              rows={5}
            />
          </label>
          <label>
            <FieldLabel required={!data.slugLocked}>Newsroom slug</FieldLabel>
            <input
              name="slug"
              required
              maxLength={120}
              defaultValue={data.slug}
              readOnly={data.slugLocked}
            />
          </label>
          {data.slugLocked && (
            <p>
              The slug is locked after activation. Contact staff for later
              changes.
            </p>
          )}
          <label>
            <span>
              <input
                type="checkbox"
                name="active"
                defaultChecked={data.active}
              />
              Activate newsroom
            </span>
          </label>
          <p>
            The public newsroom requires both Verified status and activation.
          </p>
          {data.status === "verified" && (
            <>
              <p>
                A website change returns verification to Pending and hides the
                newsroom.
              </p>
              <label>
                <span>
                  <input type="checkbox" name="confirm" required={identityChanged} />
                  <FieldLabel required={identityChanged}>I confirm any website change and the new verification review.</FieldLabel>
                </span>
              </label>
            </>
          )}
          <button disabled={busy}>Save newsroom</button>
          {data.active && data.status === "verified" && (
            <Link href={"/newsroom/" + data.slug}>View public newsroom</Link>
          )}
        </form>
      )}
      {mode === "notifications" && (
        <>
          <p>{data.unread ?? 0} unread notifications</p>
          <button
            disabled={busy}
            onClick={() =>
              void action(() =>
                request("client/notifications/read-all", "POST", {}),
              )
            }
          >
            Mark all read
          </button>
          {!data.items?.length ? (
            <p>No notifications yet.</p>
          ) : (
            <ul>
              {data.items.map((n) => (
                <li key={n.id} className="reader-row">
                  {n.template} · Email {n.state}
                  {!n.readAt && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void action(() =>
                          request(
                            "client/notifications/" + n.id + "/read",
                            "POST",
                            {},
                          ),
                        )
                      }
                    >
                      Mark read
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
