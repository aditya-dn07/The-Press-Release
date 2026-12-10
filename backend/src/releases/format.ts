// Pure shared policy: used by server validation/renderer and browser word-count display.
export const limits = {
  bodyCharacters: 30000,
  draftWritesPerMinute: 120,
  submitAttemptsPerHour: 5,
  headline: 150,
  summary: 300,
  bodyMin: 50,
  bodyMax: 800,
  byline: 100,
  location: 100,
  industries: 3,
  topics: 5,
  tags: 10,
  tag: 30,
  seoTitle: 70,
  seoDescription: 170,
  drafts: 50,
  submissions: 5,
  boilerplate: 1500,
} as const;
export const declarationVersion = "release-declarations-v1-placeholder";
export const declarations = [
  "I am authorised to submit this release for the organisation.",
  "The content is accurate and I have the right to publish it, including any quoted people and third-party material.",
  "I understand it will be reviewed, may be edited, rejected or returned for changes, and publication is not guaranteed.",
  "I understand this service publishes on The Press Release website, newsroom and RSS only, with no external distribution.",
] as const;
export function wordCount(value: string) {
  return (
    value
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []
  ).length;
}
export function escape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
export function safeLink(value: string) {
  try {
    const u = new URL(value);
    return (
      (u.protocol === "https:" && !u.username && !u.password) ||
      u.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}
export function contentError(text: string) {
  if (text.includes("<")) return "Raw HTML is not supported.";
  if (/!\[|^\s*\||`{3}|^\s*---\s*$/m.test(text))
    return "Images, tables, code and embeds are not supported.";
  const matches = text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g);
  for (const m of matches)
    if (!safeLink(m[1])) return "Links must use https or mailto.";
  return null;
}
function inline(value: string): string {
  // Tokenise before escaping: link attributes are never taken from generated markup.
  return value
    .split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g)
    .map((token) => {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (link)
        return safeLink(link[2])
          ? '<a href="' +
              escape(link[2]) +
              '" rel="nofollow noopener noreferrer">' +
              escape(link[1]) +
              "</a>"
          : escape(token);
      if (token.startsWith("**") && token.endsWith("**"))
        return "<strong>" + escape(token.slice(2, -2)) + "</strong>";
      if (token.startsWith("*") && token.endsWith("*"))
        return "<em>" + escape(token.slice(1, -1)) + "</em>";
      return escape(token);
    })
    .join("");
}
export function renderBody(body: string) {
  // Legacy plain demo paragraphs are a subset. Raw markup is escaped even for legacy rows.
  return body
    .replaceAll("\r\n", "\n")
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((block) => {
      const lines = block.split("\n");
      if (lines.every((l) => /^[-*] /.test(l)))
        return (
          "<ul>" +
          lines.map((l) => "<li>" + inline(l.slice(2)) + "</li>").join("") +
          "</ul>"
        );
      if (lines.every((l) => /^\d+\. /.test(l)))
        return (
          "<ol>" +
          lines
            .map((l) => "<li>" + inline(l.replace(/^\d+\. /, "")) + "</li>")
            .join("") +
          "</ol>"
        );
      if (lines.every((l) => /^> ?/.test(l)))
        return (
          "<blockquote>" +
          lines
            .map((l) => "<p>" + inline(l.replace(/^> ?/, "")) + "</p>")
            .join("") +
          "</blockquote>"
        );
      return lines
        .map((l) => {
          const h = /^(#{2,3}) (.+)$/.exec(l);
          return h
            ? "<h" +
                h[1].length +
                ">" +
                inline(h[2]) +
                "</h" +
                h[1].length +
                ">"
            : "<p>" + inline(l) + "</p>";
        })
        .join("");
    })
    .join("");
}
// Reject local gaps and overlaps by enumerating the only possible Auckland UTC offsets.
export function aucklandToUtc(local: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local))
    throw Error("Enter a valid Auckland date and time.");
  const base = Date.parse(local + "Z");
  if (!Number.isFinite(base)) throw Error("Invalid date.");
  const fmt = new Intl.DateTimeFormat("en-NZ", {
    timeZone: "Pacific/Auckland",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const matches = [12, 13]
    .map((offset) => new Date(base - offset * 3600000))
    .filter((d) => {
      const p = Object.fromEntries(
        fmt.formatToParts(d).map((x) => [x.type, x.value]),
      );
      return (
        p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute ===
        local
      );
    });
  if (matches.length !== 1)
    throw Error(
      matches.length
        ? "This Auckland time occurs twice. Choose an unambiguous time."
        : "This Auckland time does not exist.",
    );
  return matches[0].toISOString();
}
