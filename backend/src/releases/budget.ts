import { limits } from "./format.js";
import { ReleaseError } from "./errors.js";
// One process-local write budget shared by text and media working-copy writes.
const buckets = new Map<string, { until: number; n: number }>();
export function releaseBudget(user: string, submission = false) {
  const now = Date.now(),
    key = (submission ? "submit:" : "draft:") + user;
  for (const [k, b] of buckets) if (b.until <= now) buckets.delete(k);
  const b = buckets.get(key) ?? {
    until: now + (submission ? 3600000 : 60000),
    n: 0,
  };
  buckets.set(key, b);
  if (
    ++b.n >
    (submission ? limits.submitAttemptsPerHour : limits.draftWritesPerMinute)
  )
    throw new ReleaseError(429, {
      code: "rate_limited",
      message: "Too many release actions. Please wait.",
    });
}
