import { useState } from 'react';
import { Wrench } from 'lucide-react';

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EEF2F7] text-[#475569] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Wrench className="w-7 h-7 text-[#2563EB] mb-2" aria-hidden="true" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-center text-[#0F172A] line-clamp-2">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
