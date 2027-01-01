import { useEffect, useRef, useState } from 'react';
import { Share2, Copy, Check, MessageCircle, Send, Globe, X } from 'lucide-react';

interface ProductShareButtonProps {
  productId: string | number;
  slug?: string;
  title: string;
  initialShareCount?: number;
}

type Channel = 'copy_link' | 'whatsapp' | 'facebook' | 'x' | 'telegram' | 'native_share';

export function ProductShareButton({
  productId,
  slug,
  title,
  initialShareCount = 0,
}: ProductShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareCount, setShareCount] = useState(initialShareCount);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShareCount(initialShareCount);
  }, [initialShareCount]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const idStr = String(productId);
  const fallbackUrl = `${window.location.origin}/product/${slug || idStr}`;

  const resolveShareData = async () => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(idStr)}/share-link`);
      if (res.ok) {
        const data = await res.json();
        return {
          url: data.url || fallbackUrl,
          text: data.text || `${title} - TRS Textiles`,
        };
      }
    } catch {
      // fallback below
    }
    return { url: fallbackUrl, text: `${title} - TRS Textiles` };
  };

  const recordShare = async (channel: Channel) => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(idStr)}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel }),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.shareCount === 'number') {
          setShareCount(data.shareCount);
          return;
        }
      }
    } catch {
      // optimistic fallback below
    }
    setShareCount((c) => c + 1);
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const { url } = await resolveShareData();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement('textarea');
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setStatusMsg('Link copied');
    await recordShare('copy_link');
    setTimeout(() => {
      setCopied(false);
      setStatusMsg(null);
    }, 1800);
  };

  const handleExternal = async (
    e: React.MouseEvent,
    channel: 'whatsapp' | 'facebook' | 'x' | 'telegram'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const { url, text } = await resolveShareData();
    const encUrl = encodeURIComponent(url);
    const encText = encodeURIComponent(text);

    const targets: Record<typeof channel, string> = {
      whatsapp: `https://wa.me/?text=${encText}%20${encUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`,
      x: `https://twitter.com/intent/tweet?text=${encText}&url=${encUrl}`,
      telegram: `https://t.me/share/url?url=${encUrl}&text=${encText}`,
    };

    window.open(targets[channel], '_blank', 'noopener,noreferrer');
    await recordShare(channel);
    setOpen(false);
  };

  const handleNativeShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const { url, text } = await resolveShareData();
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        await recordShare('native_share');
        setOpen(false);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }
    await handleCopy(e);
  };

  return (
    <div ref={wrapRef} className="relative inline-flex items-center justify-center mt-2">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={`Share ${title}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-[#F8F6F2] py-2 px-3.5 rounded border border-[#0B1F3A]/25 bg-white cursor-pointer"
      >
        <Share2 className="w-3.5 h-3.5 text-current shrink-0" />
        <span>Share</span>
        {shareCount > 0 && <span className="text-[10px] opacity-70">({shareCount})</span>}
      </button>

      {open && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          className="absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-40 w-52 rounded-lg border border-[#0B1F3A]/15 bg-white shadow-lg p-1.5 text-xs text-[#0B1F3A]"
        >
          <div className="flex items-center justify-between px-2 py-1 border-b border-black/10 mb-1">
            <span className="font-medium">Share Product</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close share menu"
              className="cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F8F6F2] text-left cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link Copied!' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleExternal(e, 'whatsapp')}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F8F6F2] text-left cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleExternal(e, 'facebook')}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F8F6F2] text-left cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>Facebook</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleExternal(e, 'x')}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F8F6F2] text-left cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>X (Twitter)</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleExternal(e, 'telegram')}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F8F6F2] text-left cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-sky-600" />
            <span>Telegram</span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F8F6F2] text-left border-t border-black/10 mt-1 pt-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>More Apps...</span>
          </button>

          {statusMsg && <p className="px-2 pt-1 text-[11px] text-emerald-700">{statusMsg}</p>}
        </div>
      )}
    </div>
  );
}