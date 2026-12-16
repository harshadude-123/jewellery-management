import React, { useState } from 'react';
import { Gem, ShieldCheck, AlertCircle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function PinUnlockPage() {
  const { managerProfile, unlockWithPin, logout } = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUnlock = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const ok = await unlockWithPin(pin);
      if (!ok) {
        setError('Incorrect PIN. Please try again.');
        setPin('');
      }
    } catch {
      setError('PIN verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1B2A] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-[#D4AF37]/30 overflow-hidden">
        <div className="bg-[#142B4A] px-6 py-6 text-center border-b border-[#D4AF37]/30">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#0D1B2A] border border-[#D4AF37]/50 flex items-center justify-center mb-3">
            <Gem className="w-6 h-6 text-[#D4AF37]" />
          </div>
          <h1 className="font-brand text-base font-bold tracking-wider text-white">
            JEWELLERY MANAGEMENT
          </h1>
          <p className="text-xs text-[#F3E5B0] mt-1">Quick PIN Unlock</p>
        </div>

        <form onSubmit={handleUnlock} className="p-6 space-y-4">
          <div className="text-center">
            <p className="text-sm font-semibold text-[#142B4A]">{managerProfile?.fullName}</p>
            <p className="text-xs text-slate-500">{managerProfile?.email}</p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#253449] mb-1.5 text-center">
              Enter 4–6 Digit Quick-Unlock PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="w-full text-center tracking-[0.5em] text-lg font-bold px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 focus:border-[#142B4A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || pin.length < 4}
            className="w-full py-2.5 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white font-semibold text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
            {loading ? 'Verifying...' : 'Unlock Dashboard'}
          </button>

          <button
            type="button"
            onClick={logout}
            className="w-full py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-[#142B4A] flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Use Email &amp; Password Instead
          </button>
        </form>
      </div>
    </div>
  );
}
