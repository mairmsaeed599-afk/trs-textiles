import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { apiRequest, formatPKR, formatWhatsAppNumber } from '../api';
import { WhatsAppIcon } from './WhatsAppIcon';

const LOGO_URL = '/assets/aistudio/TRS_Textiles_Premium_Fabric_Logo_02e5639d.png';

interface SuggestedProduct {
  id: number;
  name: string;
  slug: string;
  sku: string;
  fabric_type: string;
  category_name: string;
  price: number;
  discount_price: number | null;
  stock_quantity: number;
  image: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  products?: SuggestedProduct[];
  quickReplies?: string[];
  suggestedRoute?: string;
  isError?: boolean;
}

interface AssistantApiResponse {
  reply: string;
  products: SuggestedProduct[];
  quickReplies: string[];
  suggestedRoute: string;
}

const STARTER_PROMPTS = [
  "Men's Best Fabrics",
  "Women's Summer Lawn",
  'Winter Khaddar & Velvet',
  'Cutting & Size Guide',
  'Delivery & COD Info',
  'Track My Order',
];

const ROUTE_LABELS: Record<string, string> = {
  '/products': 'Browse All Fabrics',
  '/category/men': "Explore Men's Collection",
  '/category/women': "Explore Women's Collection",
  '/category/kids': "Explore Kids' Collection",
  '/new-arrivals': 'View New Arrivals',
  '/featured': 'View Featured Collections',
  '/sale': 'View Sale & Promotions',
  '/track-order': 'Open Order Tracking',
  '/shipping-return-policy': 'Read Shipping & Returns',
  '/contact': 'Open Contact Page',
  '/about': 'About TRS Textile',
};

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text:
    "Assalam-o-Alaikum! Welcome to TRS TEXTILES.\nMain aap ka TRS AI Assistant hoon &mdash; Men's, Women's aur Kids unstitched fabrics, cutting & size guide, live prices, COD delivery ya order tracking mein aap ki mukammal madad kar sakta hoon.\n\nNeeche diye gaye topic choose karein ya English / Roman Urdu mein apna sawal likhein:",
  quickReplies: [],
};

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        const isBullet = line.startsWith('&bull;') || line.startsWith('- ') || line.startsWith('* ');
        const cleaned = isBullet ? line.replace(/^[&bull;\-*]\s*/, '') : line;
        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2">
              <span className="text-[#C9A227] font-bold leading-5 shrink-0">&bull;</span>
              <span className="leading-relaxed">{cleaned}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="leading-relaxed">
            {cleaned}
          </p>
        );
      })}
    </div>
  );
}

export function AiAssistantWidget({ whatsappNumber }: { whatsappNumber?: string }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    setLastFailedPrompt(null);
    setInput('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const data = await apiRequest<AssistantApiResponse>('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          currentPath: location.pathname,
        }),
      });

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        products: Array.isArray(data.products) ? data.products : [],
        quickReplies: Array.isArray(data.quickReplies) ? data.quickReplies : [],
        suggestedRoute: data.suggestedRoute || '',
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'Unable to connect to TRS AI Assistant right now.';
      setLastFailedPrompt(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errText,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setLastFailedPrompt(null);
    setInput('');
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    if (window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.text;
  const waPrefill = lastUserMessage
    ? `Assalam-o-Alaikum TRS TEXTILE, I was asking TRS AI Assistant about: "${lastUserMessage.slice(0, 140)}". Please assist me.`
    : 'Assalam-o-Alaikum! I would like to place an order from TRS TEXTILE. Please share the details.';
  const waHref = `https://wa.me/${formatWhatsAppNumber(whatsappNumber)}?text=${encodeURIComponent(waPrefill)}`;

  const showStarterChips = messages.length === 1 && !loading;

  return (
    <div className="fixed bottom-24 lg:bottom-6 right-4 sm:right-5 z-50 flex flex-col items-end gap-3 print:hidden">
      {/* AI Concierge Drawer Panel */}
      {isOpen && (
        <section
          aria-label="TRS TEXTILE AI Assistant"
          className="w-[calc(100vw-2.5rem)] sm:w-[400px] h-[540px] max-h-[72vh] bg-[#F8F6F2] border border-[#D8D0C0] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Concierge Header */}
          <div className="bg-[#0B1F3A] text-white px-4 py-3.5 border-b border-[#C9A227]/40 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-9 h-9 bg-[#F8F6F2] rounded-sm p-1 flex items-center justify-center shrink-0 border border-[#C9A227]/60">
                <img src={LOGO_URL} alt="TRS" className="w-full h-full object-contain" />
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#C9A227] text-[#0B1F3A] flex items-center justify-center">
                  <Sparkles className="w-2.5 h-2.5" />
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="font-sans text-base font-semibold tracking-wide text-white leading-tight truncate">
                  TRS AI Assistant
                </h2>
                <p className="text-[11px] text-[#C9A227] truncate">
                  Fabric &amp; Shopping Guide &middot; English / Roman Urdu
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Start new conversation"
                aria-label="Reset conversation"
                className="w-8 h-8 flex items-center justify-center text-white/70 hover:text-[#C9A227] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                aria-label="Close TRS AI Assistant"
                className="w-8 h-8 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLatestAssistant = !isUser && idx === messages.length - 1;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-2`}
                >
                  <div
                    className={`max-w-[90%] px-3.5 py-2.5 text-[13px] ${
                      isUser
                        ? 'bg-[#0B1F3A] text-white'
                        : msg.isError
                          ? 'bg-[#FFF5F5] border border-[#8B1E24]/30 text-[#8B1E24]'
                          : 'bg-white border border-[#E5E0D6] text-[#0B1F3A]'
                    }`}
                  >
                    {msg.isError ? (
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <p className="leading-relaxed">{msg.text}</p>
                        </div>
                        {lastFailedPrompt && (
                          <button
                            type="button"
                            onClick={() => void sendMessage(lastFailedPrompt)}
                            className="text-xs font-semibold underline underline-offset-2 hover:text-[#0B1F3A] cursor-pointer"
                          >
                            Try again
                          </button>
                        )}
                      </div>
                    ) : (
                      renderFormattedText(msg.text)
                    )}
                  </div>

                  {/* Live Recommended Fabric Product Cards */}
                  {!isUser && msg.products && msg.products.length > 0 && (
                    <div className="w-full max-w-[92%] space-y-2">
                      {msg.products.map((prod) => {
                        const effectivePrice =
                          prod.discount_price && prod.discount_price > 0
                            ? prod.discount_price
                            : prod.price;
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => handleNavigate(`/product/${prod.slug}`)}
                            className="w-full text-left bg-white border border-[#E5E0D6] hover:border-[#C9A227] transition-colors p-2 flex items-center gap-3 group cursor-pointer"
                          >
                            <img
                              src={prod.image || LOGO_URL}
                              alt={prod.name}
                              className="w-12 h-14 object-cover bg-[#F8F6F2] shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] uppercase tracking-wider text-[#A68218] font-medium truncate">
                                {prod.category_name} &middot; {prod.fabric_type}
                              </p>
                              <p className="font-sans text-xs font-semibold text-[#0B1F3A] truncate group-hover:text-[#A68218] transition-colors">
                                {prod.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs font-bold text-[#0B1F3A] tabular-nums">
                                  {formatPKR(effectivePrice)}
                                </span>
                                {prod.discount_price && prod.discount_price < prod.price && (
                                  <span className="text-[11px] text-[#0B1F3A]/45 line-through tabular-nums">
                                    {formatPKR(prod.price)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-[#0B1F3A]/40 group-hover:text-[#C9A227] shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Suggested Storefront Route Shortcut */}
                  {!isUser && msg.suggestedRoute && ROUTE_LABELS[msg.suggestedRoute] && (
                    <button
                      type="button"
                      onClick={() => handleNavigate(msg.suggestedRoute!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-medium hover:bg-[#16325B] transition-colors cursor-pointer"
                    >
                      <span>{ROUTE_LABELS[msg.suggestedRoute]}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#C9A227]" />
                    </button>
                  )}

                  {/* Dynamic Follow-up Quick Replies */}
                  {isLatestAssistant &&
                    !loading &&
                    msg.quickReplies &&
                    msg.quickReplies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5 max-w-[95%]">
                        {msg.quickReplies.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => void sendMessage(qr)}
                            className="px-2.5 py-1 bg-white border border-[#C9A227]/60 text-[11px] font-medium text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white hover:border-[#0B1F3A] transition-colors cursor-pointer"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {/* Starter Guide Quick Buttons */}
            {showStarterChips && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="text-left px-3 py-2 bg-white border border-[#E5E0D6] hover:border-[#C9A227] hover:bg-[#FFFDF8] text-xs font-medium text-[#0B1F3A] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Thinking Indicator */}
            {loading && (
              <div className="flex items-start">
                <div className="bg-white border border-[#E5E0D6] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#0B1F3A]/70">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C9A227]" />
                  <span>TRS AI is checking fabrics...</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Direct WhatsApp Human Support Bar */}
          <div className="px-4 py-2 bg-[#EFECE4] border-t border-[#E5E0D6] flex items-center justify-between gap-2 text-[11px] text-[#0B1F3A]/75 shrink-0">
            <span>Direct WhatsApp support chahiye?</span>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#128C43] hover:underline shrink-0"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          {/* Message Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#E5E0D6] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              maxLength={1000}
              placeholder="Ask about Boski, Lawn, prices, COD..."
              className="flex-1 min-w-0 px-3 py-2 bg-[#F8F6F2] border border-[#E5E0D6] text-xs sm:text-sm text-[#0B1F3A] placeholder:text-[#0B1F3A]/45 focus:outline-none focus:border-[#0B1F3A] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to TRS AI Assistant"
              className="w-10 h-10 bg-[#0B1F3A] text-[#C9A227] hover:bg-[#16325B] disabled:opacity-40 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Dual Floating Launcher Stack: TRS AI Assistant + Official WhatsApp Logo */}
      <div className="flex flex-col items-end gap-3">
        {/* Circular Dark-Blue AI Assistant Logo Button */}
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-label={isOpen ? 'Close TRS AI Assistant' : 'Open TRS AI Assistant'}
          title="TRS AI Assistant"
          className="w-14 h-14 rounded-full bg-[#0B1F3A] text-white border-2 border-white/90 shadow-xl hover:bg-[#16325B] hover:scale-105 transition-all flex items-center justify-center cursor-pointer"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-white" strokeWidth={2.25} />
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="w-7 h-7 text-white"
            >
              <path d="M12 4V2.5" />
              <circle cx="12" cy="2" r="0.8" fill="currentColor" stroke="none" />
              <rect x="4" y="6" width="16" height="12" rx="4" />
              <path d="M2 11v2" />
              <path d="M22 11v2" />
              <circle cx="9.2" cy="11.5" r="1.15" fill="currentColor" stroke="none" />
              <circle cx="14.8" cy="11.5" r="1.15" fill="currentColor" stroke="none" />
              <path d="M9.5 15c.8.65 1.6.95 2.5.95s1.7-.3 2.5-.95" />
              <path
                d="M19.5 3l.45 1.15L21.1 4.6l-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45L19.5 3z"
                fill="currentColor"
                stroke="none"
              />
            </svg>
          )}
        </button>

        {/* Official WhatsApp Logo Button */}
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with TRS Textile on WhatsApp"
          title="Chat on WhatsApp"
          className="w-14 h-14 rounded-full bg-[#25D366] text-white shadow-xl hover:bg-[#1EBE5D] hover:scale-105 transition-all flex items-center justify-center"
        >
          <WhatsAppIcon className="w-8 h-8" />
        </a>
      </div>
    </div>
  );
}

