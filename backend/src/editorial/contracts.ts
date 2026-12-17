import { BadRequestException, ConflictException } from '@nestjs/common';
import { z } from 'zod';
export class CategoryInUse extends ConflictException {}
export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException();
  return result.data;
}
export const uuid = z.uuid();
export const reason = z.string().trim().min(10).max(2000);
export const revision = z.number().int().nonnegative();
export const checklist = z.strictObject({ accuracy: z.boolean(), rights: z.boolean(), safety: z.boolean(), classification: z.boolean() });
export const decisionInput = z.strictObject({
  revision, versionId: uuid, action: z.enum(['approve','changes','reject','comment','escalate','reopen']),
  suggestion:z.strictObject({quote:z.string().trim().min(1).max(500),replacement:z.string().trim().min(1).max(500).regex(/^[^<>\r\n]+$/)}).optional(),
  comment: z.string().trim().max(2000).default(''), checklist: checklist.optional(),
});
export const queueInput = z.strictObject({
  publisher:z.string().trim().max(160).optional(), industry:z.string().trim().max(120).optional(),
  location:z.string().trim().max(120).optional(),reviewer:z.string().trim().max(120).optional(),
  from:z.iso.date().optional(),to:z.iso.date().optional(),
  sort: z.enum(['updatedAt','title','status']).default('updatedAt'),
  direction: z.enum(['asc','desc']).default('desc'),
  q: z.string().trim().max(160).default(''), status: z.enum(['Submitted','InReview','ChangesRequested','Resubmitted','Approved','Scheduled','Published','Rejected','Withdrawn']).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});
export const featureInput=z.strictObject({
  featured:z.boolean(),reason,featureRank:z.number().int().min(0).max(99999).optional(),
  featureStart:z.iso.datetime().nullable().optional(),featureEnd:z.iso.datetime().nullable().optional(),
}).refine(d=>!d.featureStart||!d.featureEnd||Date.parse(d.featureStart)<Date.parse(d.featureEnd));
export const homeInput=z.strictObject({
  sections:z.array(z.enum(['featured','sectors','why-us','recent','process-redesign'])).max(5)
    .refine(items=>new Set(items).size===items.length),
});
// A concrete offset is mandatory; the wall clock must round-trip in the selected IANA zone.
export function scheduleTime(at: string, timezone: string, now = new Date()) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?[+-]\d\d:\d\d$/.test(at)) throw new BadRequestException('Explicit UTC offset required');
  const instant = new Date(at);
  if (!Number.isFinite(+instant) || instant <= now) throw new BadRequestException('Choose a future time');
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23' }).formatToParts(instant).map(p=>[p.type,p.value]));
    if (`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}` !== at.slice(0,19)) throw Error();
  } catch { throw new BadRequestException('Time and offset do not match the timezone'); }
  return instant;
}
