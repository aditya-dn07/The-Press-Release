export const statuses = [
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
] as const;
export type Status = (typeof statuses)[number];
export const statusLabel: Record<Status, string> = {
  Draft: "Draft",
  Submitted: "Submitted",
  InReview: "In Review",
  ChangesRequested: "Changes Requested",
  Resubmitted: "Resubmitted",
  Approved: "Approved",
  Scheduled: "Scheduled",
  Published: "Published",
  Rejected: "Rejected",
  Withdrawn: "Withdrawn/Unpublished",
};
export const transitions = {
  client: {
    Draft: ["Submitted"],
    Submitted: ["Draft"],
    ChangesRequested: ["Resubmitted"],
  },
  reviewer: {
    Submitted: ["InReview"],
    Resubmitted: ["InReview"],
    InReview: ["ChangesRequested", "Approved", "Rejected"],
  },
  publisher: {
    Approved: ["Scheduled", "Published"],
    Scheduled: ["Approved", "Published"],
    Published: ["Withdrawn"],
  },
} as const;
export function allows(
  actor: keyof typeof transitions,
  from: Status,
  to: Status,
) {
  const map: Partial<Record<Status, readonly Status[]>> = transitions[actor];
  return map[from]?.includes(to) ?? false;
}
export const editable = (s: Status) =>
  s === "Draft" || s === "ChangesRequested";
