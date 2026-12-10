import { z } from "zod";
export const PUBLISHER_TERMS_VERSION = "publisher-terms-v1-placeholder";
export const PUBLISHER_TERMS_WORDING =
  "I confirm that I am authorised to represent this organisation and accept the placeholder publisher terms, subject to legal review.";
export const httpsUrl = z
  .url()
  .max(500)
  .refine((v) => {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password;
  });
export const slug = z
  .string()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const reserved = new Set([
  "admin",
  "api",
  "auth",
  "client",
  "reader",
  "newsroom",
  "press-releases",
  "login",
  "register",
  "support",
  "www",
]);
export const profileInput = z.strictObject({
  name: z.string().trim().min(1).max(200),
  legalName: z.string().trim().max(200).nullable().default(null),
  website: httpsUrl.nullable().default(null),
  industry: slug.nullable().default(null),
  region: slug.nullable().default(null),
});
export const publisherInput = profileInput.extend({
  acceptTerms: z.literal(true),
});
export const newsroomInput = z.strictObject({
  description: z.string().trim().max(1000),
  website: httpsUrl.nullable(),
  socialLinks: z.array(httpsUrl).max(5),
  slug,
  active: z.boolean(),
});
export const contactInput = z.strictObject({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  phone: z.string().trim().max(60).nullable().default(null),
});
export const verificationInput = z.strictObject({
  statement: z.string().trim().min(1).max(2000),
  website: httpsUrl.nullable(),
  contact: z.string().trim().max(300).optional(),
});
export function clientMemberLimit() {
  const n = Number(process.env.CLIENT_MEMBER_LIMIT ?? 10);
  if (!Number.isSafeInteger(n) || n < 1 || n > 1000)
    throw Error("Invalid CLIENT_MEMBER_LIMIT");
  return n;
}
