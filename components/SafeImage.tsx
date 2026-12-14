'use client';

import { useState } from 'react';

// Renders nothing when the image is missing or 404s, letting the parent's
// background show through. Use a styled background on the parent so the
// fallback state is intentional, not a broken-image icon.
export function SafeImage({
  src,
  alt = '',
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [errored, setErrored] = useState(false);
  if (!src || errored) return null;
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img src={src} alt={alt} loading="lazy" {...props} onError={() => setErrored(true)} />;
}
