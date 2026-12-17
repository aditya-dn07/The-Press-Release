import type { ImageVariant } from "./media-types";
export type ClientImage = {
  publicId: string;
  id: string;
  altText: string;
  caption: string;
  credit: string;
  position: number;
  hero: boolean;
  variants: Record<string, ImageVariant>;
};
export type MediaLimits = {
  releaseWidth: number;
  releaseHeight: number;
  logoWidth: number;
  logoHeight: number;
  fileBytes: number;
  images: number;
  assets: number;
  storageBytes: number;
  uploadsPerHour: number;
  dimension: number;
  pixels: number;
  alt: number;
  caption: number;
  credit: number;
  videoLength: number;
};
export type MediaState = {
  revision: number;
  images: ClientImage[];
  videoUrl: string | null;
  socialImageAssetId: string | null;
  usage: { assets: number; storageBytes: number };
  limits: MediaLimits;
  rightsVersion: string;
  rightsWording: string;
};
export type LogoState = Pick<
  MediaState,
  "usage" | "limits" | "rightsVersion" | "rightsWording"
> & {
  logo: {
    id: string;
    altText: string;
    url: string;
    width: number;
    height: number;
  } | null;
};
export const mib = (n: number) => (n / 1024 / 1024).toFixed(2);
