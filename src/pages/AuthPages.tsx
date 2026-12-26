import { Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useStore } from '../context/StoreContext';
import type { User } from '../types';

export function LoginPage() {
  const navigate = useNavigate();
  const isAdminLogin = typeof window !== 'undefined' && (window.location.pathname === '/login' || window.location.pathname.startsWith('/admin'));
  const { setSession, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await setSession(res.token, res.user);
      showToast(`Welcome back, ${res.user.name}.`);
      navigate(res.user.role === 'admin' ? '/admin' : '/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-[#E5E0D6] p-8 space-y-6">
        <div className="text-center space-y-1.5">
          {!isAdminLogin && (
            <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium">TRS TEXTILES</p>
          )}
          <h1 className="font-serif text-3xl font-semibold text-[#0B1F3A]">Sign In</h1>
          <p className="text-xs text-[#0B1F3A]/65">
            Access your orders, saved wishlist, and faster checkout.
          </p>
        </div>

        {error && <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Email Address</label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm pr-10"
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#0B1F3A]/75">Password</label>
              <Link to="/forgot-password" className="text-xs text-[#A68218] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div style={{ position: 'relative', width: '100%' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={{ width: '100%', paddingRight: '2.5rem' }}
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm focus:outline-none focus:border-[#0B1F3A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
                className="text-[#0B1F3A]/65 hover:text-[#0B1F3A]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

{!isAdminLogin && (
        <div className="pt-4 border-t border-[#F1ECE3] text-center text-xs text-[#0B1F3A]/70">
          <p>
            New to TRS TEXTILES?{' '}
            <Link to="/register" className="font-semibold text-[#0B1F3A] hover:text-[#A68218]">
              Create an account
            </Link>
          </p>
        </div>
        )}
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password }),
      });
      await setSession(res.token, res.user);
      showToast('Account created! Welcome to TRS TEXTILES.');
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-[#E5E0D6] p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium">TRS TEXTILES</p>
          <h1 className="font-serif text-3xl font-semibold text-[#0B1F3A]">Create Account</h1>
          <p className="text-xs text-[#0B1F3A]/65">
            Join for order tracking, saved wishlists, and seasonal previews.
          </p>
        </div>

        {error && <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ayesha Siddiqui"
              className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ayesha@example.com"
              className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Phone / WhatsApp</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 300 0000000"
              className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Password (min 8 characters)</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Confirm Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="pt-4 border-t border-[#F1ECE3] text-center text-xs text-[#0B1F3A]/70">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#0B1F3A] hover:text-[#A68218]">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code, newPassword }),
      });
      showToast('Password updated! Please sign in.');
      navigate('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-[#E5E0D6] p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium">Account Recovery</p>
          <h1 className="font-serif text-3xl font-semibold text-[#0B1F3A]">Reset Password</h1>
        </div>

        {error && <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}
        {message && (
          <div className="p-3.5 bg-[#F8F6F2] border border-[#C9A227]/60 text-xs text-[#0B1F3A]">
            <p>{message}</p>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] cursor-pointer"
            >
              {loading ? 'Sending...' : 'Request Reset Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Verification Code</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter 8-character code"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] cursor-pointer"
            >
              {loading ? 'Updating...' : 'Set New Password'}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-[#0B1F3A]/70">
          <Link to="/login" className="hover:underline">
            ← Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
