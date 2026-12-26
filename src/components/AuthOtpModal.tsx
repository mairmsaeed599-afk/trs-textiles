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
  const [mode, setMode] = useState<'otp' | 'forgot'>('otp');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  // Forgot password state
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setInfo('');
  }, [open]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!open) return null;

  const requestCode = async () => {
    setError('');
    setInfo('');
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
    if (loading || codeValue.length !== 6) return;
    setError('');
    setInfo('');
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
      setMode('otp');
      setForgotStep('request');
      setResetCode('');
      setNewPassword('');
      setConfirmPassword('');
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

  const requestPasswordReset = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      setForgotStep('reset');
      setCooldown(45);
      setInfo(res?.message || 'Reset code sent to your email.');
    } catch (err: any) {
      setError(err?.message || 'Failed to send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const confirmPasswordReset = async () => {
    setError('');
    setInfo('');

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ message?: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: forgotEmail.trim(),
          code: resetCode.trim(),
          newPassword,
        }),
      });
      showToast(res?.message || 'Password updated successfully.');
      setMode('otp');
      setStep('email');
      setForgotStep('request');
      setEmail(forgotEmail.trim());
      setResetCode('');
      setNewPassword('');
      setConfirmPassword('');
      setInfo('Password updated. Sign in with OTP or use your new password.');
    } catch (err: any) {
      setError(err?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#0B1F3A]/10">
        <div className="flex items-center justify-between mb-4">
          <span className="font-serif text-lg font-semibold text-[#0B1F3A]">TRS TEXTILES</span>
          <button
            type="button"
            onClick={() => { setMode('otp'); setStep('email'); setForgotStep('request'); setDigits(['','','','','','']); setResetCode(''); setNewPassword(''); setConfirmPassword(''); setError(''); setInfo(''); onClose(); }}
            className="text-sm text-[#0B1F3A]/60 hover:text-[#0B1F3A]"
          >
            ✕
          </button>
        </div>

        {mode === 'otp' ? (
          step === 'email' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                requestCode();
              }}
              className="space-y-4"
            >
              <div>
                <h2 className="text-xl font-semibold text-[#0B1F3A]">Sign in or create account</h2>
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#0B1F3A]/20 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A]"
              />
              {info && <p className="text-xs text-emerald-700">{info}</p>}
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-medium text-white hover:bg-[#16325b] disabled:opacity-60"
              >
                {loading ? 'Sending code...' : 'Continue'}
              </button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setForgotEmail(email);
                    setForgotStep('request');
                    setMode('forgot');
                  }}
                  className="text-xs font-medium text-[#B9A05B] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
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
                    onClick={() => { setError(''); setInfo(''); setDigits(['','','','','','']); setStep('email'); }}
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
          )
        ) : forgotStep === 'request' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              requestPasswordReset();
            }}
            className="space-y-4"
          >
            <div>
              <h2 className="text-xl font-semibold text-[#0B1F3A]">Forgot password</h2>
              <p className="text-xs text-[#0B1F3A]/65 mt-1">
                Enter your account email to receive a reset code.
              </p>
            </div>
            <input
              type="email"
              required
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#0B1F3A]/20 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A]"
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-medium text-white hover:bg-[#16325b] disabled:opacity-60"
            >
              {loading ? 'Sending reset code...' : 'Send reset code'}
            </button>
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfo('');
                  setMode('otp');
                }}
                className="text-xs text-[#0B1F3A]/75 underline"
              >
                Back to sign in
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmPasswordReset();
            }}
            className="space-y-3"
          >
            <div>
              <h2 className="text-xl font-semibold text-[#0B1F3A]">Reset password</h2>
              <p className="text-xs text-[#0B1F3A]/65 mt-1">
                Code sent to <span className="font-medium text-[#0B1F3A]">{forgotEmail}</span>
              </p>
            </div>
            <input
              type="text"
              required
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              placeholder="6-digit reset code"
              className="w-full rounded-lg border border-[#0B1F3A]/20 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A]"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="w-full rounded-lg border border-[#0B1F3A]/20 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A]"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-lg border border-[#0B1F3A]/20 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A]"
            />
            {info && <p className="text-xs text-emerald-700">{info}</p>}
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-medium text-white hover:bg-[#16325b] disabled:opacity-60"
            >
              {loading ? 'Updating password...' : 'Reset password'}
            </button>
            <div className="flex items-center justify-between text-xs text-[#0B1F3A]/75">
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={requestPasswordReset}
                className="underline disabled:opacity-50"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfo('');
                  setForgotStep('request');
                  setMode('otp');
                }}
                className="underline"
              >
                Back to sign in
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}