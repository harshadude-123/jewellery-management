import React, { useState } from 'react';
import { Gem, Hammer, LogOut, CheckCircle2, Play } from 'lucide-react';
import { formatDate } from '../lib/constants';
import { StatusBadge } from '../components/StatusBadge';
import { updateOrderStatus } from '../services/firestoreService';

export function GoldsmithWorkbenchPage({ goldsmithProfile, orders, onLogout }) {
  const [busyId, setBusyId] = useState(null);

  const handleProgress = async (order, nextStatus) => {
    setBusyId(order.id);
    try {
      await updateOrderStatus({
        orderDocId: order.id,
        newStatus: nextStatus,
        actorName: goldsmithProfile.fullName,
        actorUid: goldsmithProfile.authUid,
        isGoldsmith: true,
        note: `Updated by goldsmith ${goldsmithProfile.fullName}`,
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col">
      <header className="bg-[#142B4A] text-white px-6 h-16 flex items-center justify-between border-b border-[#D4AF37]/30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0D1B2A] border border-[#D4AF37]/50 flex items-center justify-center">
            <Gem className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div>
            <div className="font-brand text-sm font-bold tracking-wider">JEWELLERY MANAGEMENT</div>
            <div className="text-[11px] text-[#F3E5B0]">
              Goldsmith Workbench — {goldsmithProfile.fullName}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D1B2A] text-xs font-medium"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </header>

      <main className="max-w-5xl w-full mx-auto p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Hammer className="w-5 h-5 text-[#142B4A]" />
          <h1 className="font-display text-xl font-bold text-[#142B4A]">
            My Assigned Orders ({orders.length})
          </h1>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center text-sm text-slate-400 border border-slate-200">
            No orders currently assigned to you.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders.map((o) => (
              <div
                key={o.id}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#142B4A]">{o.orderId}</span>
                  <StatusBadge status={o.orderStatus} />
                </div>
                <div className="text-sm font-semibold text-[#253449]">{o.orderName}</div>
                <div className="text-xs text-slate-500">
                  {o.metalType} ({o.metalQuality}) · {o.quantity}g · Due: {formatDate(o.dueDate)}
                </div>
                {o.assignmentNote && (
                  <div className="p-2.5 rounded-xl bg-[#F5F7FB] text-xs text-[#253449]">
                    <strong>Manager Note:</strong> {o.assignmentNote}
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  {o.orderStatus === 'Assigned to Goldsmith' && (
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() => handleProgress(o, 'In Production')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#142B4A] text-white text-xs font-semibold"
                    >
                      <Play className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Start Production
                    </button>
                  )}
                  {(o.orderStatus === 'Assigned to Goldsmith' ||
                    o.orderStatus === 'In Production') && (
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() => handleProgress(o, 'Completed')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
