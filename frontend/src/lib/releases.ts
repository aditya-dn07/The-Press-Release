import type {Rich,Suggestion} from "../../../backend/src/releases/format";
export const articleKey = /^(?=.{1,120}$)[a-z0-9]+(?:-[a-z0-9]+)*$/i;
export {
  limits,
  wordCount,
  declarations,
  aucklandToUtc,
} from "../../../backend/src/releases/format";
export {
  statusLabel,
  statuses,
  editable,
} from "../../../backend/src/releases/state";
export type { Status } from "../../../backend/src/releases/state";
export type Draft = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  bodyRich?: Rich;
  boilerplateRich?: Rich;
  byline: string;
  location: string;
  seoTitle: string;
  seoDescription: string;
  boilerplate: string;
  contactId: string | null;
  requestedAt: string | null;
  requestedLocal?: string | null;
  industries: string[];
  region: string | null;
  city: string | null;
  topics: string[];
  tags: string[];
  revision: number;
  status: import("../../../backend/src/releases/state").Status;
  slugLocked: boolean;
  versions: { number: number; submittedAt: string }[];
  company?: string;
  role?: string;
  organisationStatus?: string;
  reviews?: {suggestion?:Suggestion|null;id:string;decision:string;comment:string|null;createdAt:string;version:{number:number}}[];
};
export type Option = { id: string; name: string; regionId?: string };
export type Options = {
  industries: Option[];
  regions: Option[];
  cities: Option[];
  topics: Option[];
  tags:{slug:string;name:string}[];
};
export function localTime(value: string | null) {
  if (!value) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-NZ", {
      timeZone: "Pacific/Auckland",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(value))
      .map((x) => [x.type, x.value]),
  );
  return p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute;
}
