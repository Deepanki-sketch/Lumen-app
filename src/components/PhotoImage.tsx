'use client';

import { useState } from 'react';

type Props = {
  photoId: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  variant?: 'full' | 'thumb';
  className?: string;
};

export function PhotoImage({
  photoId,
  alt,
  width,
  height,
  variant = 'full',
  className,
}: Props) {
  const src =
    variant === 'thumb'
      ? `/media/photo/${photoId}?variant=thumb`
      : `/media/photo/${photoId}`;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <div
        className={`photo-missing ${className ?? ''}`}
        role="img"
        aria-label={alt || 'Photograph unavailable'}
        style={
          width && height
            ? { aspectRatio: `${width} / ${height}` }
            : { aspectRatio: '4 / 3' }
        }
      >
        <span className="annotation">Photograph unavailable</span>
        <span>The image file could not be loaded just now.</span>
      </div>
    );
  }

  return (
    // Native <img> avoids Next Image optimization bypassing our private auth route.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width ?? undefined}
      height={height ?? undefined}
      loading={variant === 'thumb' ? 'lazy' : 'eager'}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}
