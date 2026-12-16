import React, { useMemo, useState } from 'react';
import {
  Bell,
  AlertTriangle,
  CheckCheck,
  Archive,
  Mail,
  Info,
} from 'lucide-react';
import {
  NOTIFICATION_TYPES,
  formatDate,
  formatDateTime,
  isOrderDelayed,
  getOverdueDays,
} from '../lib/constants';
import { isEmailConfigured } from '../lib/firebase';
import {
  markNotificationRead,
  markAllNotificationsRead,
  archiveNotifications,
} from '../services/firestoreService';

export function NotificationsPage({
  notifications,
  orders,
  onSelectOrderByDocId,
}) {
  const [typeFilter, setTypeFilter] = useState('All');
  const [readFilter, setReadFilter] = useState('all'); // 'all' | 'unread' | 'read'
  const [busy, setBusy] = useState(false);

  const activeNotifications = useMemo(
    () => notifications.filter((n) => !n.isArchived),
    [notifications]
  );

  const delayedOrders = useMemo(
    () =>
      orders
        .filter((o) => isOrderDelayed(o))
        .sort((a, b) => getOverdueDays(b.dueDate) - getOverdueDays(a.dueDate)),
    [orders]
  );

  const filtered = useMemo(() => {
    return activeNotifications.filter((n) => {
      if (typeFilter !== 'All' && n.type !== typeFilter) return false;
      if (readFilter === 'unread' && n.isRead) return false;
      if (readFilter === 'read' && !n.isRead) return false;
      return true;
    });
  }, [activeNotifications, typeFilter, readFilter]);

  const unreadCount = activeNotifications.filter((n) => !n.isRead).length;

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      await markNotificationRead(notif.id);
    }
    if (notif.orderDocId) {
      onSelectOrderByDocId(notif.orderDocId);
    }
  };

  const handleMarkAllRead = async () => {
    setBusy(true);
    try {
      await markAllNotificationsRead(activeNotifications);
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveAll = async () => {
    setBusy(true);
    try {
      await archiveNotifications(filtered);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      {/* Header + Controls */}
      <div className="shrink-0 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-[#142B4A]">
              Notification Centre
            </h1>
            <p className="text-xs text-slate-500">
              {unreadCount} unread alert(s) · {delayedOrders.length} currently delayed order(s)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium border ${
                isEmailConfigured
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              {isEmailConfigured
                ? 'Email Delivery Configured'
                : 'Email Delivery Not Configured (In-App Active)'}
            </span>

            <button
              type="button"
              disabled={busy || unreadCount === 0}
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white text-xs font-semibold disabled:opacity-50"
            >
              <CheckCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
              Mark All Read
            </button>

            <button
              type="button"
              disabled={busy || filtered.length === 0}
              onClick={handleArchiveAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#142B4A] text-xs font-semibold disabled:opacity-50"
            >
              <Archive className="w-3.5 h-3.5" />
              Archive View
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Notification Categories</option>
            {NOTIFICATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div className="flex rounded-xl border border-slate-200 overflow-hidden text-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: 'Unread' },
              { id: 'read', label: 'Read' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReadFilter(tab.id)}
                className={`px-3 py-1.5 font-medium transition ${
                  readFilter === tab.id
                    ? 'bg-[#142B4A] text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Delayed Orders Banner + Notification Feed */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-hidden">
        {/* Left: Live Delay Detection Panel */}
        <div className="bg-white rounded-2xl border border-red-200/80 shadow-xs flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-red-100 bg-red-50/70 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <h2 className="font-display text-sm font-semibold text-red-900">
              Automatic Delay Detection ({delayedOrders.length})
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2.5">
            {delayedOrders.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No overdue orders detected.
              </div>
            ) : (
              delayedOrders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onSelectOrderByDocId(o.id)}
                  className="w-full text-left p-3 rounded-xl bg-red-50/50 hover:bg-red-50 border border-red-200 transition text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-red-800">{o.orderId}</span>
                    <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                      {getOverdueDays(o.dueDate)}d Delayed
                    </span>
                  </div>
                  <div className="font-semibold text-[#253449]">
                    {o.orderName} — {o.customerName}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Due: {formatDate(o.dueDate)} · Status: {o.orderStatus}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Goldsmith: {o.assignedGoldsmithName || 'Unassigned'}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right: Notification Feed (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="font-display text-sm font-semibold text-[#142B4A]">
              Activity &amp; Alert Feed
            </span>
            {!isEmailConfigured && (
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Info className="w-3.5 h-3.5" /> Configure EmailJS or webhook in .env for email alerts
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-10 text-center">
                <Bell className="w-10 h-10 text-slate-300 mb-2" />
                <p className="text-sm font-medium text-slate-600">No notifications to display</p>
                <p className="text-xs text-slate-400 mt-1">
                  Order creations, goldsmith completions, and delay alerts appear here automatically.
                </p>
              </div>
            ) : (
              filtered.map((n) => {
                const isDelay = n.type === 'Order Delayed';
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-left px-5 py-3.5 flex items-start justify-between gap-4 hover:bg-[#F5F7FB] transition ${
                      !n.isRead ? 'bg-[#F3E5B0]/15' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${
                          isDelay
                            ? 'bg-red-500'
                            : !n.isRead
                            ? 'bg-[#D4AF37]'
                            : 'bg-slate-300'
                        }`}
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-[#142B4A]">{n.title}</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium">
                            {n.type}
                          </span>
                        </div>
                        <p className="text-xs text-[#253449] mt-0.5">{n.message}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                      {formatDateTime(n.createdAt)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
