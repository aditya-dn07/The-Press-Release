export type ImageVariant = { url: string; width: number; height: number };
export type PublicImage = {
  publicId: string;
  altText: string;
  caption: string;
  credit: string;
  position: number;
  hero: boolean;
  variants: Record<string, ImageVariant>;
};
export type ArticleMedia = {
  images: PublicImage[];
  socialImage: string | null;
  videoUrl: string | null;
};
