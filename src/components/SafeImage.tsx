import { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => { setFailed(false); }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EDE8DF] to-[#DFD8CA] text-[#0B1F3A]/60 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Scissors className="w-6 h-6 text-[#C9A227] mb-2" strokeWidth={1.5} />
        <span className="font-sans text-xs tracking-wide px-3 text-center">
          {fallbackLabel || 'TRS Textile'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
