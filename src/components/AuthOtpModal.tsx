import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api';
import { useStore } from '../context/StoreContext';
import type { User } from '../types';

interface AuthOtpModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthOtpModal({ open, onClose }: AuthOtpModalProps) {
  const { setSession, showToast } = useStore();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!open) return;
    setError('');
  }, [open]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!open) return null;

  const requestCode = async () => {
    setError('');
    setLoading(true);
    try {
      await apiRequest('/api/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), marketingOptIn }),
      });
      setStep('code');
      setCooldown(45);
      showToast('6-digit verification code sent to your email.');
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } catch (err: any) {
      setError(err?.message || 'Failed to send code.');
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (codeValue: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), code: codeValue }),
      });
      await setSession(res.token, res.user);
      showToast('Signed in successfully.');
      setDigits(['', '', '', '', '', '']);
      setStep('email');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      pasted.forEach((ch, i) => {
        next[i] = ch;
      });
      setDigits(next);
      inputsRef.current[Math.min(pasted.length, 5)]?.focus();
      if (pasted.length === 6) verifyCode(next.join(''));
      return;
    }
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) inputsRef.current[index + 1]?.focus();
    const joined = next.join('');
    if (joined.length === 6 && !next.includes('')) verifyCode(joined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#0B1F3A]/10">
        <div className="flex items-center justify-between mb-4">
          <span className="font-serif text-lg font-semibold text-[#0B1F3A]">TRS TEXTILES</span>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-[#0B1F3A]/60 hover:text-[#0B1F3A]"
          >
            ✕
          </button>
        </div>

        {step === 'email' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              requestCode();
            }}
            className="space-y-4"
          >
            <div>
              <h2 className="text-xl font-semibold text-[#0B1F3A]">Sign in or create account</h2>
              <p className="text-sm text-[#0B1F3A]/65 mt-1">
                Enter your email to receive a 6-digit verification code.
              </p>
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#0B1F3A]/20 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A]"
            />
            <label className="flex items-center gap-2 text-xs text-[#0B1F3A]/75">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
              />
              Email me with news and offers
            </label>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-medium text-white hover:bg-[#16325b] disabled:opacity-60"
            >
              {loading ? 'Sending code...' : 'Continue'}
            </button>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyCode(digits.join(''));
            }}
            className="space-y-4"
          >
            <div>
              <h2 className="text-xl font-semibold text-[#0B1F3A]">Enter code</h2>
              <p className="text-sm text-[#0B1F3A]/65 mt-1">
                Sent to <span className="font-medium text-[#0B1F3A]">{email}</span>{' '}
                <button
                  type="button"
                  onClick={() => setStep('email')}
                  className="underline ml-1 text-[#0B1F3A]"
                >
                  Change
                </button>
              </p>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    inputsRef.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={d}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !digits[i] && i > 0) {
                      inputsRef.current[i - 1]?.focus();
                    }
                  }}
                  className="h-12 text-center text-lg font-semibold rounded-lg border border-[#0B1F3A]/25 focus:border-[#0B1F3A] outline-none"
                />
              ))}
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading || digits.join('').length !== 6}
              className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-medium text-white hover:bg-[#16325b] disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Submit'}
            </button>
            <div className="text-center">
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={requestCode}
                className="text-xs text-[#0B1F3A]/75 underline disabled:opacity-50"
              >
                {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}


