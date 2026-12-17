import { richInput } from "./rich-input.js";
import { z } from "zod";
import { limits, contentError, aucklandToUtc } from "./format.js";
import { slug, reserved } from "../client/contracts.js";
const text = (max: number) =>
  z
    .string()
    .max(max)
    .refine((v) => !/[<>]/.test(v), "Raw HTML is not supported.");
export const patchFields = z
  .strictObject({
    title: text(limits.headline),
    summary: text(limits.summary),
    bodyRich: richInput("story", limits.bodyCharacters),
    boilerplateRich: richInput("light", limits.boilerplate),
    body: z
      .string()
      .max(limits.bodyCharacters)
      .refine(
        (v) => !contentError(v),
        "Use supported text formatting and https/mailto links only.",
      ),
    byline: text(limits.byline),
    location: text(limits.location),
    seoTitle: text(limits.seoTitle),
    seoDescription: text(limits.seoDescription),
    boilerplate: text(limits.boilerplate),
    slug: slug.refine((v) => !reserved.has(v), "Reserved slug"),
    industries: z.array(z.uuid()).max(limits.industries),
    region: z.uuid().nullable(),
    city: z.uuid().nullable(),
    topics: z.array(z.uuid()).max(limits.topics),
    tags: z
      .array(
        z
          .string()
          .max(limits.tag)
          .transform((v) =>
            v
              .toLowerCase()
              .trim()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, ""),
          ),
      )
      .max(limits.tags),
    contactId: z.uuid().nullable(),
    requestedLocal: z
      .string()
      .nullable()
      .refine((v) => {
        if (!v) return true;
        try {
          aucklandToUtc(v);
          return true;
        } catch {
          return false;
        }
      }, "Choose an unambiguous valid Auckland time."),
  })
  .partial();
export const patchInput = patchFields.extend({
  revision: z.number().int().nonnegative(),
});
export const actionInput = z.strictObject({
  revision: z.number().int().nonnegative(),
});
export const submitInput = actionInput.extend({
  declarations: z.tuple([
    z.literal(true),
    z.literal(true),
    z.literal(true),
    z.literal(true),
  ]),
});
export const listInput = z.strictObject({
  q: z.string().max(150).optional(),
  status: z
    .enum([
      "Draft",
      "Submitted",
      "InReview",
      "ChangesRequested",
      "Resubmitted",
      "Approved",
      "Scheduled",
      "Published",
      "Rejected",
      "Withdrawn",
    ])
    .optional(),
  page: z.string().max(500).optional(),
});
export type Patch = z.infer<typeof patchFields>;
