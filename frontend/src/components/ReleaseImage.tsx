"use client";

import Image, { type ImageProps } from "next/image";
import { useState, type ReactNode } from "react";
import Icon from "./Icon";

type Props = Omit<ImageProps, "src" | "onError"> & {
  src: string;
  fallback?: ReactNode;
};

export default function ReleaseImage({ src, alt, fallback, ...props }: Props) {
  const [failedUrl, setFailedUrl] = useState<string>();
  if (failedUrl === src) {
    return fallback ?? (
      <div className="release-image-alt">
        <Icon name="image" />
        {alt}
      </div>
    );
  }
  return <Image {...props} src={src} alt={alt} onError={() => setFailedUrl(src)} />;
}
