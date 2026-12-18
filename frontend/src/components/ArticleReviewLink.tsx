import Link from "next/link";
import { editable, type Status } from "@/lib/releases";
import styles from "./Directory.module.css";

const actions: Partial<Record<Status, string>> = {
  Submitted: "Review & approve",
  Resubmitted: "Review & approve",
  InReview: "Review & approve",
  Approved: "Publish or schedule",
  Scheduled: "Manage publication",
};

export function ArticleReviewLink({ status, slug }: { status: Status; slug: string }) {
  const label = actions[status];
  if (!label) return null;
  return (
    <Link prefetch={false} className={styles.primary} href={"/admin/releases/" + slug}>
      {label}
    </Link>
  );
}

export function SubmissionHint({ status, detail = false }: { status: Status; detail?: boolean }) {
  if (!editable(status)) return null;
  const draft = status === "Draft";
  return (
    <span className={detail ? styles.notice : styles.meta}>
      {draft ? "Awaiting publisher submission" : "Awaiting publisher resubmission"}
      {detail && <>. The publisher owner must open <strong>Preview and submit</strong>, confirm the four declarations and
        select <strong>{draft ? "Submit for review" : "Resubmit"}</strong> before you can approve it.</>}
    </span>
  );
}
