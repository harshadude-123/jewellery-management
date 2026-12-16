import React, { useEffect, useState } from 'react';
import {
  X,
  Printer,
  Trash2,
  Edit3,
  Hammer,
  IndianRupee,
  Clock,
  CheckCircle2,
  AlertTriangle,
  History,
  Save,
} from 'lucide-react';
import {
  ORDER_STATUSES,
  formatINR,
  formatDate,
  formatDateTime,
  isOrderDelayed,
  getOverdueDays,
} from '../lib/constants';
import { StatusBadge, PaymentBadge } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';
import {
  updateOrder,
  updateOrderStatus,
  assignGoldsmithToOrder,
  recordOrderPayment,
  deleteOrder,
  subscribePaymentRecords,
} from '../services/firestoreService';

export function OrderDetailsModal({
  order,
  goldsmiths,
  managerProfile,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'billing' | 'history'
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedGoldsmithId, setSelectedGoldsmithId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentNote, setPaymentNote] = useState('');
  const [paymentRecords, setPaymentRecords] = useState([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!order) return;
    setSelectedStatus(order.orderStatus || 'Order Created');
    setSelectedGoldsmithId(order.assignedGoldsmithId || '');
    setEditForm({
      orderName: order.orderName || '',
      customerName: order.customerName || '',
      mobileNumber: order.mobileNumber || '',
      dueDate: order.dueDate || '',
      specialInstructions: order.specialInstructions || '',
      orderNotes: order.orderNotes || '',
    });
    setEditing(false);
    setFeedback('');

    const unsub = subscribePaymentRecords(order.id, setPaymentRecords);
    return () => unsub();
  }, [order]);

  if (!order) return null;

  const delayed = isOrderDelayed(order);
  const overdueDays = delayed ? getOverdueDays(order.dueDate) : 0;
  const activeGoldsmiths = (goldsmiths || []).filter((g) => g.status === 'Active');

  const handleSaveEdit = async () => {
    setBusy(true);
    try {
      await updateOrder(order.id, editForm, managerProfile, 'Updated customer/order details');
      setEditing(false);
      setFeedback('Order details updated.');
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = async (newStatus) => {
    setBusy(true);
    try {
      await updateOrderStatus({
        orderDocId: order.id,
        newStatus,
        actorName: managerProfile.fullName,
        actorUid: managerProfile.uid,
        managerEmail: managerProfile.email,
      });
      setSelectedStatus(newStatus);
      setFeedback(`Status updated to ${newStatus}.`);
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAssignGoldsmith = async () => {
    const gs = activeGoldsmiths.find((g) => g.id === selectedGoldsmithId);
    if (!gs) return;
    setBusy(true);
    try {
      await assignGoldsmithToOrder({
        orderDocId: order.id,
        goldsmith: gs,
        note: assignNote,
        manager: managerProfile,
      });
      setAssignNote('');
      setFeedback(`Assigned to ${gs.fullName}.`);
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!paymentAmount || Number(paymentAmount) <= 0) return;
    setBusy(true);
    try {
      await recordOrderPayment({
        orderDocId: order.id,
        amount: paymentAmount,
        method: paymentMethod,
        note: paymentNote,
        manager: managerProfile,
      });
      setPaymentAmount('');
      setPaymentNote('');
      setFeedback('Payment recorded successfully.');
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteOrder(order.id, order.orderId, managerProfile);
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      setFeedback(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/65 backdrop-blur-xs p-3 sm:p-5">
        <div
          id="printable-order-sheet"
          className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[#D4AF37]/30 overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* Header */}
          <div className="shrink-0 px-6 py-4 bg-[#142B4A] text-white flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-lg sm:text-xl font-bold">{order.orderId}</h2>
                <StatusBadge status={order.orderStatus} overdueDays={overdueDays} />
                <PaymentBadge status={order.paymentStatus} />
              </div>
              <p className="text-xs text-[#F3E5B0] mt-0.5">
                {order.orderName} — Customer: {order.customerName} ({order.mobileNumber})
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                title="Print Order Details"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                title="Delete / Cancel Order"
                className="p-2 rounded-xl bg-red-500/20 hover:bg-red-600 transition text-red-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="shrink-0 px-6 bg-[#F5F7FB] border-b border-slate-200 flex items-center gap-4 print:hidden">
            {[
              { id: 'overview', label: 'Order & Production' },
              { id: 'billing', label: 'Billing & Payments' },
              { id: 'history', label: 'Production History' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`py-3 text-xs font-semibold border-b-2 transition ${
                  activeTab === t.id
                    ? 'border-[#D4AF37] text-[#142B4A]'
                    : 'border-transparent text-slate-500 hover:text-[#142B4A]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-5 text-sm">
            {feedback && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            {delayed && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800 flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>
                  <strong>Delayed Order:</strong> Crossed due date ({formatDate(order.dueDate)}) by{' '}
                  <strong>{overdueDays} day(s)</strong>.{' '}
                  {order.assignedGoldsmithName
                    ? `Assigned to ${order.assignedGoldsmithName}.`
                    : 'Not yet assigned to a goldsmith.'}
                </span>
              </div>
            )}

            {activeTab === 'overview' && (
              <div className="space-y-5">
                {/* Quick Status & Manager Review Bar */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#F5F7FB] p-4 rounded-2xl border border-slate-200 print:hidden">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Update Production Status
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#142B4A]"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busy || selectedStatus === order.orderStatus}
                        onClick={() => handleStatusUpdate(selectedStatus)}
                        className="px-3.5 py-2 rounded-xl bg-[#142B4A] text-white text-xs font-semibold disabled:opacity-50"
                      >
                        Update
                      </button>
                    </div>
                    {order.orderStatus === 'Completed' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusUpdate('Ready for Delivery')}
                        className="mt-2 w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                      >
                        Approve Work → Mark Ready for Delivery
                      </button>
                    )}
                    {order.orderStatus === 'Ready for Delivery' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusUpdate('Delivered')}
                        className="mt-2 w-full py-2 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-semibold transition"
                      >
                        Confirm Customer Delivery → Mark Delivered
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Assign / Reassign Goldsmith
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={selectedGoldsmithId}
                        onChange={(e) => setSelectedGoldsmithId(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#142B4A]"
                      >
                        <option value="">-- Select Goldsmith --</option>
                        {activeGoldsmiths.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.fullName} ({g.specialisation})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busy || !selectedGoldsmithId}
                        onClick={handleAssignGoldsmith}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#D4AF37] text-[#0D1B2A] text-xs font-bold disabled:opacity-50"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        Assign
                      </button>
                    </div>
                    <input
                      type="text"
                      value={assignNote}
                      onChange={(e) => setAssignNote(e.target.value)}
                      placeholder="Optional note for goldsmith..."
                      className="mt-2 w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                </div>

                {/* Details + Design + Cost Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="md:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-[#142B4A]">
                        Customer &amp; Metal Specifications
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditing((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#142B4A] hover:text-[#D4AF37] print:hidden"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {editing ? 'Cancel Edit' : 'Edit Details'}
                      </button>
                    </div>

                    {editing ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Order Name
                          </label>
                          <input
                            type="text"
                            value={editForm.orderName}
                            onChange={(e) =>
                              setEditForm({ ...editForm, orderName: e.target.value })
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Customer Name
                          </label>
                          <input
                            type="text"
                            value={editForm.customerName}
                            onChange={(e) =>
                              setEditForm({ ...editForm, customerName: e.target.value })
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Mobile Number
                          </label>
                          <input
                            type="tel"
                            value={editForm.mobileNumber}
                            onChange={(e) =>
                              setEditForm({ ...editForm, mobileNumber: e.target.value })
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Due Date
                          </label>
                          <input
                            type="date"
                            value={editForm.dueDate}
                            onChange={(e) =>
                              setEditForm({ ...editForm, dueDate: e.target.value })
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Special Instructions
                          </label>
                          <textarea
                            rows={2}
                            value={editForm.specialInstructions}
                            onChange={(e) =>
                              setEditForm({ ...editForm, specialInstructions: e.target.value })
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2 flex justify-end">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleSaveEdit}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#142B4A] text-white text-xs font-semibold"
                          >
                            <Save className="w-3.5 h-3.5" />
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-white p-4 rounded-xl border border-slate-200">
                        <div>
                          <span className="text-slate-400 block">Order Date</span>
                          <span className="font-semibold">{formatDate(order.orderDate)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Due Date</span>
                          <span className="font-semibold text-[#142B4A]">
                            {formatDate(order.dueDate)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Assigned Goldsmith</span>
                          <span className="font-semibold">
                            {order.assignedGoldsmithName || 'Unassigned'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Metal &amp; Quality</span>
                          <span className="font-semibold">
                            {order.metalType} ({order.metalQuality})
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Weight / Quantity</span>
                          <span className="font-semibold">
                            {order.quantity} {order.quantityUnit || 'g'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Applied Rate / g</span>
                          <span className="font-semibold">{formatINR(order.appliedRatePerGram)}</span>
                        </div>
                        {order.specialInstructions && (
                          <div className="col-span-2 sm:col-span-3 pt-2 border-t border-slate-100">
                            <span className="text-slate-400 block">Special Instructions</span>
                            <span className="text-[#253449]">{order.specialInstructions}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Cost Breakdown */}
                    <div className="bg-[#0D1B2A] text-white rounded-xl p-4 text-xs space-y-1.5">
                      <div className="text-[11px] uppercase tracking-wider text-[#F3E5B0] font-semibold mb-2">
                        Original Cost Breakdown
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-300">Metal Cost</span>
                        <span>{formatINR(order.metalCost)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-300">Making Charges</span>
                        <span>{formatINR(order.makingCharges)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-300">Wastage + Labour + Other</span>
                        <span>
                          {formatINR(
                            Number(order.wastageCharges || 0) +
                              Number(order.labourCharges || 0) +
                              Number(order.otherCharges || 0)
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between text-amber-300">
                        <span>Discount</span>
                        <span>-{formatINR(order.discount)}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-white/15 font-bold text-sm text-[#D4AF37]">
                        <span>Final Amount</span>
                        <span>{formatINR(order.finalAmount)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Design Image */}
                  <div className="bg-[#F5F7FB] rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center">
                    {order.designImage ? (
                      <img
                        src={order.designImage}
                        alt={order.orderName}
                        className="w-full max-h-60 object-contain rounded-lg bg-white p-2"
                      />
                    ) : (
                      <div className="py-12 text-center text-xs text-slate-400">
                        No design image attached
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'billing' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-4 rounded-xl bg-[#F5F7FB] border border-slate-200">
                    <div className="text-[11px] text-slate-500">Estimated Amount</div>
                    <div className="font-display text-lg font-bold text-[#142B4A]">
                      {formatINR(order.estimatedAmount)}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F5F7FB] border border-slate-200">
                    <div className="text-[11px] text-slate-500">Final Amount</div>
                    <div className="font-display text-lg font-bold text-[#142B4A]">
                      {formatINR(order.finalAmount)}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-green-50 border border-green-200">
                    <div className="text-[11px] text-green-700">Advance / Paid</div>
                    <div className="font-display text-lg font-bold text-green-800">
                      {formatINR(order.advancePaid)}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-[11px] text-amber-800">Remaining Balance</div>
                    <div className="font-display text-lg font-bold text-amber-900">
                      {formatINR(order.remainingBalance)}
                    </div>
                  </div>
                </div>

                {/* Record Payment Form */}
                <form
                  onSubmit={handleRecordPayment}
                  className="bg-white rounded-xl border border-slate-200 p-4 space-y-3"
                >
                  <h4 className="font-display text-sm font-semibold text-[#142B4A] flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#D4AF37]" />
                    Record Payment
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      required
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="Amount (₹)"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    >
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                    </select>
                    <input
                      type="text"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      placeholder="Reference / note (optional)"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white text-xs font-semibold"
                  >
                    Record Payment
                  </button>
                </form>

                {/* Payment History */}
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F5F7FB] border-b border-slate-200 text-xs font-semibold text-[#142B4A]">
                    Payment Transactions
                  </div>
                  {paymentRecords.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No payment transactions recorded yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {paymentRecords.map((p) => (
                        <div key={p.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-[#142B4A]">{formatINR(p.amount)}</span>{' '}
                            <span className="text-slate-500">via {p.method}</span>
                            {p.note && <span className="text-slate-400"> — {p.note}</span>}
                          </div>
                          <span className="text-slate-400">{formatDateTime(p.recordedAt)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-3">
                <h4 className="font-display text-sm font-semibold text-[#142B4A] flex items-center gap-2">
                  <History className="w-4 h-4 text-[#D4AF37]" />
                  Order &amp; Production Timeline
                </h4>
                {!order.history?.length ? (
                  <div className="p-6 text-center text-xs text-slate-400">No history recorded.</div>
                ) : (
                  <div className="space-y-2.5">
                    {[...order.history].reverse().map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#F5F7FB] border border-slate-200 flex items-start justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#142B4A]">{item.action}</div>
                          <div className="text-slate-600 mt-0.5">{item.note}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">By {item.by}</div>
                        </div>
                        <div className="text-[11px] text-slate-400 whitespace-nowrap flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(item.at)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="Delete Order"
        message={`Are you sure you want to permanently delete order ${order.orderId} (${order.orderName})? This action cannot be undone.`}
        confirmLabel="Delete Order"
        variant="danger"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
