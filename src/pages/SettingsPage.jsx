import React, { useState } from 'react';
import {
  User,
  Coins,
  Hammer,
  Shield,
  Receipt,
  Sliders,
  History,
  CheckCircle2,
  AlertCircle,
  Lock,
  LogOut,
  Mail,
} from 'lucide-react';
import {
  METAL_TYPES,
  METAL_QUALITIES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  formatINR,
  formatDateTime,
} from '../lib/constants';
import { isEmailConfigured } from '../lib/firebase';
import { generateSalt, hashPin, saveSessionMeta } from '../lib/security';
import {
  updateManagerProfile,
  upsertMetalRate,
} from '../services/firestoreService';

const SETTINGS_TABS = [
  { id: 'profile', label: 'Manager Profile', icon: User },
  { id: 'rates', label: 'Gold & Metal Rates', icon: Coins },
  { id: 'goldsmiths', label: 'Goldsmiths', icon: Hammer },
  { id: 'security', label: 'Security & PIN', icon: Shield },
  { id: 'billing', label: 'Billing & Shop', icon: Receipt },
  { id: 'orders', label: 'Order Preferences', icon: Sliders },
  { id: 'logs', label: 'Activity History', icon: History },
];

export function SettingsPage({
  managerProfile,
  metalRates,
  goldsmiths,
  activityLogs,
  onRefreshProfile,
  onChangePassword,
  onResetPassword,
  onLockSession,
  onLogout,
  onNavigateGoldsmiths,
}) {
  const [activeTab, setActiveTab] = useState('profile');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Profile state
  const [fullName, setFullName] = useState(managerProfile?.fullName || '');
  const [newPassword, setNewPassword] = useState('');

  // Rate state
  const [rateMetal, setRateMetal] = useState('Gold');
  const [rateQuality, setRateQuality] = useState('22K');
  const [rateCustomQuality, setRateCustomQuality] = useState('');
  const [rateValue, setRateValue] = useState('');

  // Security PIN state
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');

  // Billing & Shop state
  const [shopForm, setShopForm] = useState({
    shopName: managerProfile?.shopSettings?.shopName || 'JEWELLERY MANAGEMENT',
    phone: managerProfile?.shopSettings?.phone || '',
    address: managerProfile?.shopSettings?.address || '',
    gstNumber: managerProfile?.shopSettings?.gstNumber || '',
    invoicePrefix: managerProfile?.billingSettings?.invoicePrefix || 'JM-INV',
    defaultPaymentStatus: managerProfile?.billingSettings?.defaultPaymentStatus || 'Unpaid',
  });

  // Order preferences state
  const [orderPrefs, setOrderPrefs] = useState({
    defaultOrderStatus: managerProfile?.orderSettings?.defaultOrderStatus || 'Order Created',
    defaultDueDays: managerProfile?.orderSettings?.defaultDueDays ?? 7,
    approachingDueDays: managerProfile?.orderSettings?.approachingDueDays ?? 2,
    enableDelayAlerts: managerProfile?.orderSettings?.enableDelayAlerts ?? true,
    enableEmailAlerts: managerProfile?.orderSettings?.enableEmailAlerts ?? false,
  });

  const showMsg = (msg) => {
    setError('');
    setFeedback(msg);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setBusy(true);
    try {
      await updateManagerProfile(
        managerProfile.uid,
        { fullName: fullName.trim() },
        fullName.trim()
      );
      await onRefreshProfile();
      showMsg('Manager profile updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      await onChangePassword(newPassword);
      setNewPassword('');
      showMsg('Password updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateRate = async (e) => {
    e.preventDefault();
    const quality = rateQuality === 'Custom' ? rateCustomQuality.trim() || 'Custom' : rateQuality;
    setBusy(true);
    try {
      await upsertMetalRate({
        metalType: rateMetal,
        quality,
        ratePerGram: rateValue,
        performedBy: managerProfile.uid,
        performedByName: managerProfile.fullName,
      });
      setRateValue('');
      showMsg(`Updated ${rateMetal} (${quality}) rate.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSetPin = async (e) => {
    e.preventDefault();
    if (pinInput.length < 4 || pinInput.length > 6) {
      setError('PIN must be 4 to 6 digits.');
      return;
    }
    if (pinInput !== pinConfirm) {
      setError('PIN and Confirm PIN do not match.');
      return;
    }
    setBusy(true);
    try {
      const salt = generateSalt();
      const hash = await hashPin(pinInput, salt);
      await updateManagerProfile(
        managerProfile.uid,
        { pinEnabled: true, pinHash: hash, pinSalt: salt },
        managerProfile.fullName
      );
      saveSessionMeta({
        uid: managerProfile.uid,
        email: managerProfile.email,
        fullName: managerProfile.fullName,
        pinEnabled: true,
      });
      await onRefreshProfile();
      setPinInput('');
      setPinConfirm('');
      showMsg('Quick-Unlock PIN enabled and secured.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDisablePin = async () => {
    setBusy(true);
    try {
      await updateManagerProfile(
        managerProfile.uid,
        { pinEnabled: false, pinHash: null, pinSalt: null },
        managerProfile.fullName
      );
      saveSessionMeta({
        uid: managerProfile.uid,
        email: managerProfile.email,
        fullName: managerProfile.fullName,
        pinEnabled: false,
      });
      await onRefreshProfile();
      showMsg('Quick-Unlock PIN disabled.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBilling = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateManagerProfile(
        managerProfile.uid,
        {
          shopSettings: {
            shopName: shopForm.shopName,
            phone: shopForm.phone,
            address: shopForm.address,
            gstNumber: shopForm.gstNumber,
          },
          billingSettings: {
            currency: 'INR',
            invoicePrefix: shopForm.invoicePrefix,
            defaultPaymentStatus: shopForm.defaultPaymentStatus,
          },
        },
        managerProfile.fullName
      );
      await onRefreshProfile();
      showMsg('Billing and shop settings saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveOrderPrefs = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateManagerProfile(
        managerProfile.uid,
        { orderSettings: orderPrefs },
        managerProfile.fullName
      );
      await onRefreshProfile();
      showMsg('Order & notification preferences saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-full flex flex-col lg:flex-row gap-4 overflow-hidden">
      {/* Sidebar Tabs */}
      <aside className="shrink-0 lg:w-64 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-3 flex lg:flex-col gap-1 overflow-x-auto custom-scrollbar">
        {SETTINGS_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setFeedback('');
                setError('');
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                active
                  ? 'bg-[#142B4A] text-white'
                  : 'text-[#253449] hover:bg-[#F5F7FB]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#D4AF37]' : 'text-slate-400'}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Panel */}
      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 overflow-y-auto custom-scrollbar">
        {feedback && (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* A. MANAGER PROFILE */}
        {activeTab === 'profile' && (
          <div className="max-w-xl space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142B4A]">Manager Profile</h2>
              <p className="text-xs text-slate-500">Manage your account name and password.</p>
            </div>
            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Manager Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Email Address</label>
                <input
                  type="email"
                  readOnly
                  value={managerProfile?.email || ''}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F5F7FB] text-slate-500"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#142B4A] text-white font-semibold"
              >
                Save Profile
              </button>
            </form>

            <form onSubmit={handlePasswordChange} className="pt-5 border-t border-slate-100 space-y-3 text-xs">
              <h3 className="font-semibold text-sm text-[#142B4A]">Change Password</h3>
              <div>
                <label className="block font-semibold mb-1">New Password (min 6 characters)</label>
                <input
                  type="password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#0D1B2A] text-white font-semibold"
              >
                Update Password
              </button>
            </form>
          </div>
        )}

        {/* B. GOLD & METAL RATES */}
        {activeTab === 'rates' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142B4A]">
                Gold &amp; Metal Rate Settings
              </h2>
              <p className="text-xs text-slate-500">
                New orders automatically use these configured rates. Historical orders keep their original rate.
              </p>
            </div>

            <form
              onSubmit={handleUpdateRate}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#F5F7FB] p-4 rounded-2xl border border-slate-200 text-xs items-end"
            >
              <div>
                <label className="block font-semibold mb-1">Metal Type</label>
                <select
                  value={rateMetal}
                  onChange={(e) => {
                    const m = e.target.value;
                    setRateMetal(m);
                    setRateQuality((METAL_QUALITIES[m] || ['Custom'])[0]);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {METAL_TYPES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Quality / Purity</label>
                <select
                  value={rateQuality}
                  onChange={(e) => setRateQuality(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {(METAL_QUALITIES[rateMetal] || ['Custom']).map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
              </div>
              {rateQuality === 'Custom' && (
                <div>
                  <label className="block font-semibold mb-1">Custom Quality</label>
                  <input
                    type="text"
                    required
                    value={rateCustomQuality}
                    onChange={(e) => setRateCustomQuality(e.target.value)}
                    placeholder="e.g., 916"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">Rate per Gram (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={rateValue}
                  onChange={(e) => setRateValue(e.target.value)}
                  placeholder="e.g., 7450.00"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white font-semibold"
              >
                Update Rate
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#F5F7FB] text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Metal Type</th>
                    <th className="py-2.5 px-4">Quality</th>
                    <th className="py-2.5 px-4 text-right">Current Rate / g</th>
                    <th className="py-2.5 px-4">Last Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metalRates.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        No metal rates configured yet. Add rates above to auto-populate Place Order.
                      </td>
                    </tr>
                  ) : (
                    metalRates.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 px-4 font-semibold text-[#142B4A]">{r.metalType}</td>
                        <td className="py-2.5 px-4">{r.quality}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-[#142B4A]">
                          {formatINR(r.ratePerGram)}
                        </td>
                        <td className="py-2.5 px-4 text-slate-500">
                          {formatDateTime(r.updatedAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* C. GOLDSMITH SETTINGS */}
        {activeTab === 'goldsmiths' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#142B4A]">
                  Goldsmith Directory Summary
                </h2>
                <p className="text-xs text-slate-500">
                  Manage goldsmith profiles, status, and workload from the Goldsmiths page.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateGoldsmiths}
                className="px-4 py-2 rounded-xl bg-[#142B4A] text-white text-xs font-semibold"
              >
                Open Goldsmith Management
              </button>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {goldsmiths.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">No goldsmiths registered.</div>
              ) : (
                goldsmiths.map((g) => (
                  <div key={g.id} className="px-4 py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-[#142B4A]">{g.fullName}</span>{' '}
                      <span className="text-slate-400">· {g.specialisation}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        g.status === 'Active'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {g.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* D. SECURITY SETTINGS */}
        {activeTab === 'security' && (
          <div className="max-w-xl space-y-6 text-xs">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142B4A]">
                Security &amp; Quick-Unlock PIN
              </h2>
              <p className="text-slate-500">
                Quick PIN is cryptographically hashed (SHA-256 + salt) and never bypasses Firebase Auth.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F7FB] border border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm text-[#142B4A]">Quick PIN Status</div>
                <div className="text-slate-500">
                  {managerProfile?.pinEnabled ? 'Enabled for returning sessions' : 'Disabled'}
                </div>
              </div>
              {managerProfile?.pinEnabled && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onLockSession}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#142B4A] text-white font-semibold"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Lock Now
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDisablePin}
                    className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 border border-red-200 font-semibold"
                  >
                    Disable PIN
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={handleSetPin} className="space-y-3">
              <h3 className="font-semibold text-sm text-[#142B4A]">
                {managerProfile?.pinEnabled ? 'Change Quick-Unlock PIN' : 'Enable Quick-Unlock PIN'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 4–6 digit PIN"
                  className="px-3.5 py-2 rounded-xl border border-slate-200"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  value={pinConfirm}
                  onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
                  placeholder="Confirm PIN"
                  className="px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#142B4A] text-white font-semibold"
              >
                Save PIN
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={async () => {
                  await onResetPassword(managerProfile.email);
                  showMsg(`Password reset email sent to ${managerProfile.email}.`);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold text-[#142B4A]"
              >
                Send Password Reset Email
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out of Session
              </button>
            </div>
          </div>
        )}

        {/* E. BILLING SETTINGS */}
        {activeTab === 'billing' && (
          <form onSubmit={handleSaveBilling} className="max-w-xl space-y-4 text-xs">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142B4A]">
                Billing &amp; Shop Settings
              </h2>
              <p className="text-slate-500">Default currency is Indian Rupees (INR ₹).</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Shop Name</label>
                <input
                  type="text"
                  value={shopForm.shopName}
                  onChange={(e) => setShopForm({ ...shopForm, shopName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Shop Phone</label>
                <input
                  type="tel"
                  value={shopForm.phone}
                  onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Shop Address</label>
                <input
                  type="text"
                  value={shopForm.address}
                  onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">GSTIN (Optional)</label>
                <input
                  type="text"
                  value={shopForm.gstNumber}
                  onChange={(e) => setShopForm({ ...shopForm, gstNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Invoice Prefix</label>
                <input
                  type="text"
                  value={shopForm.invoicePrefix}
                  onChange={(e) => setShopForm({ ...shopForm, invoicePrefix: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Default Payment Status</label>
                <select
                  value={shopForm.defaultPaymentStatus}
                  onChange={(e) =>
                    setShopForm({ ...shopForm, defaultPaymentStatus: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {PAYMENT_STATUSES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#142B4A] text-white font-semibold"
            >
              Save Billing Settings
            </button>
          </form>
        )}

        {/* F. ORDER SETTINGS */}
        {activeTab === 'orders' && (
          <form onSubmit={handleSaveOrderPrefs} className="max-w-xl space-y-4 text-xs">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142B4A]">
                Order &amp; Alert Preferences
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Default Initial Status</label>
                <select
                  value={orderPrefs.defaultOrderStatus}
                  onChange={(e) =>
                    setOrderPrefs({ ...orderPrefs, defaultOrderStatus: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Default Due Window (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={orderPrefs.defaultDueDays}
                  onChange={(e) =>
                    setOrderPrefs({ ...orderPrefs, defaultDueDays: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Approaching Deadline Alert (Days Before)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={orderPrefs.approachingDueDays}
                  onChange={(e) =>
                    setOrderPrefs({ ...orderPrefs, approachingDueDays: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={orderPrefs.enableDelayAlerts}
                onChange={(e) =>
                  setOrderPrefs({ ...orderPrefs, enableDelayAlerts: e.target.checked })
                }
              />
              <span>Enable automatic in-app delay detection &amp; notifications</span>
            </label>

            <div className="p-3.5 rounded-xl bg-[#F5F7FB] border border-slate-200 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isEmailConfigured}
                  checked={isEmailConfigured && orderPrefs.enableEmailAlerts}
                  onChange={(e) =>
                    setOrderPrefs({ ...orderPrefs, enableEmailAlerts: e.target.checked })
                  }
                />
                <span className="font-semibold flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  Send email notifications for completions &amp; delays
                </span>
              </label>
              {!isEmailConfigured && (
                <p className="text-[11px] text-amber-700">
                  Email delivery is not configured. Set <code>VITE_EMAILJS_*</code> or{' '}
                  <code>VITE_EMAIL_WEBHOOK_URL</code> in <code>.env</code> to enable email alerts.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#142B4A] text-white font-semibold"
            >
              Save Preferences
            </button>
          </form>
        )}

        {/* G. HISTORY & ACTIVITY LOG */}
        {activeTab === 'logs' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142B4A]">
                History &amp; Activity Log
              </h2>
              <p className="text-xs text-slate-500">
                Immutable audit trail of orders, assignments, status changes, rates, and billing updates.
              </p>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {activityLogs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No activity logs recorded yet.
                </div>
              ) : (
                activityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="px-4 py-3 flex items-start justify-between gap-4 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#142B4A]">{log.actionType}</span>
                      <p className="text-[#253449] mt-0.5">{log.description}</p>
                      <span className="text-[11px] text-slate-400">
                        By {log.performedByName || 'Manager'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
