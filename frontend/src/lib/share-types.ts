import type { PublicImage } from "./media-types";
export type SharePage = {
  title: string;
  summary: string | null;
  body: string | null;
  bodyRich?: import("../../../backend/src/releases/format").Rich;
  byline: string | null;
  location: string | null;
  company: string;
  media: { images: PublicImage[]; videoUrl: string | null };
};
export type ShareList = {
  eligible: boolean;
  active: number;
  items: {
    id: string;
    creator: string;
    createdAt: string;
    expiresAt: string;
    lastAccessedAt: string | null;
    status: "Active" | "Expired" | "Revoked";
    canRevoke: boolean;
  }[];
};
