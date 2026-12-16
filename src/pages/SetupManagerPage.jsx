import React, { useState } from 'react';
import { Gem, UserCheck, LogOut, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function SetupManagerPage() {
  const { firebaseUser, completeFirstTimeSetup, logout } = useAuth();
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await completeFirstTimeSetup(fullName.trim());
    } catch (err) {
      setError(err.message || 'Failed to save manager profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1B2A] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#D4AF37]/30 overflow-hidden">
        <div className="bg-[#142B4A] px-8 py-6 text-center border-b border-[#D4AF37]/30">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#0D1B2A] border border-[#D4AF37]/50 flex items-center justify-center mb-3">
            <Gem className="w-6 h-6 text-[#D4AF37]" />
          </div>
          <h1 className="font-brand text-lg font-bold tracking-wider text-white">
            WELCOME TO JEWELLERY MANAGEMENT
          </h1>
          <p className="text-xs text-[#F3E5B0] mt-1">First-Time Manager Account Setup</p>
        </div>

        <form onSubmit={handleConfirm} className="p-7 space-y-4">
          <div className="text-sm text-[#253449]">
            Signed in as <span className="font-semibold text-[#142B4A]">{firebaseUser?.email}</span>.
            Please enter your full name to personalize your dashboard and audit logs.
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#253449] mb-1.5">
              Manager Full Name
            </label>
            <input
              type="text"
              required
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Rajesh Verma"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 focus:border-[#142B4A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white font-semibold text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <UserCheck className="w-4 h-4 text-[#D4AF37]" />
            {loading ? 'Saving Profile...' : 'Confirm & Open Dashboard'}
          </button>

          <button
            type="button"
            onClick={logout}
            className="w-full py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-red-600 flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out and use another account
          </button>
        </form>
      </div>
    </div>
  );
}
