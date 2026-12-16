import React, { useState } from 'react';
import { Gem, Eye, EyeOff, Lock, Mail, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { firebaseInitError } from '../lib/firebase';

export function LoginPage() {
  const { signIn, registerManager, resetPassword, isFirebaseConfigured } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'register' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'reset') {
        await resetPassword(email.trim());
        setInfo('Password reset link sent to your email address.');
      } else if (mode === 'register') {
        await registerManager(email.trim(), password);
      } else {
        await signIn(email.trim(), password);
      }
    } catch (err) {
      setError(err.message?.replace('Firebase: ', '') || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1B2A] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#D4AF37]/30 overflow-hidden">
        <div className="bg-[#142B4A] px-8 py-7 text-center border-b border-[#D4AF37]/30">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#0D1B2A] border border-[#D4AF37]/50 flex items-center justify-center mb-3 shadow-inner">
            <Gem className="w-7 h-7 text-[#D4AF37]" />
          </div>
          <h1 className="font-brand text-xl font-bold tracking-wider text-white">
            JEWELLERY MANAGEMENT
          </h1>
          <p className="text-xs text-[#F3E5B0] mt-1 tracking-wide">
            Jewellery Management System
          </p>
        </div>

        <div className="p-7">
          {firebaseInitError && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 p-4 text-xs text-red-800 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Firebase Initialization Error
              </div>
              <p>{firebaseInitError}</p>
            </div>
          )}

          {!isFirebaseConfigured && (
            <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-1.5">
              <div className="font-semibold flex items-center gap-1.5 text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Firebase Configuration Required
              </div>
              <p>
                Add your Firebase Spark (free) project keys to a <code className="bg-amber-100 px-1 rounded">.env</code> file
                (see <code className="bg-amber-100 px-1 rounded">.env.example</code>) and enable Email/Password Authentication &amp; Cloud Firestore.
              </p>
            </div>
          )}

          <div className="mb-5">
            <h2 className="font-display text-xl font-semibold text-[#142B4A]">
              {mode === 'signin'
                ? 'Manager Sign In'
                : mode === 'register'
                ? 'Create Manager Account'
                : 'Reset Password'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'signin'
                ? 'Sign in with your authorised store credentials.'
                : mode === 'register'
                ? 'Register a new store manager account.'
                : 'Enter your email to receive a password reset link.'}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="mb-4 rounded-xl bg-green-50 border border-green-200 px-3.5 py-2.5 text-xs text-green-700 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#253449] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="manager@jewelleryshop.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 focus:border-[#142B4A]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-semibold text-[#253449] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 focus:border-[#142B4A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#142B4A]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !isFirebaseConfigured}
              className="w-full py-2.5 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                'Please wait...'
              ) : mode === 'signin' ? (
                'Sign In'
              ) : mode === 'register' ? (
                'Create Account'
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  Send Reset Link
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            {mode === 'signin' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError('');
                    setInfo('');
                  }}
                  className="text-slate-500 hover:text-[#142B4A] font-medium"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setInfo('');
                  }}
                  className="text-[#142B4A] hover:text-[#D4AF37] font-semibold"
                >
                  First-time setup? Register
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setInfo('');
                }}
                className="text-[#142B4A] hover:text-[#D4AF37] font-semibold"
              >
                Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
