import { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  width?: number;
  height?: number;
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
}

function optimizeCloudinaryUrl(url: string, width?: number): string {
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  const parts = url.split('/image/upload/');
  if (parts.length !== 2) return url;
  const transforms = ['f_auto', 'q_auto:eco'];
  if (width && width > 0) transforms.push(`w_${width}`);
  const rest = parts[1];
  if (/^(f_auto|q_auto|w_\d+|c_)/.test(rest)) return url;
  return `${parts[0]}/image/upload/${transforms.join(',')}/${rest}`;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  width,
  height,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority = 'auto',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const cleanAlt = (alt || '').trim() || fallbackLabel || 'TRS Textile';

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EDE8DF] to-[#DFD8CA] text-[#0B1F3A]/60 select-none ${className}`}
        role="img"
        aria-label={cleanAlt}
      >
        <Scissors className="w-6 h-6 text-[#C9A227] mb-2" strokeWidth={1.5} />
        <span className="font-sans text-xs tracking-wide px-3 text-center">
          {fallbackLabel || 'TRS Textile'}
        </span>
      </div>
    );
  }

  const optimizedSrc = optimizeCloudinaryUrl(src, width);

  return (
    <img
      src={optimizedSrc}
      alt={cleanAlt}
      width={width}
      height={height}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
