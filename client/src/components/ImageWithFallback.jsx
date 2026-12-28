import { useState } from 'react';

/** Shows a real photo from /public/images. If the file is missing, a neutral placeholder is shown instead. */
export default function ImageWithFallback({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={`hp-img-fallback ${className}`} role="img" aria-label={alt}>
        <i className="bi bi-house-heart" />
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} />;
}
