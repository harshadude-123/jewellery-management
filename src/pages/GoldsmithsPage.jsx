import React, { useMemo, useState } from 'react';
import {
  Hammer,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Edit3,
  UserX,
  UserCheck,
  RefreshCw,
  X,
  Phone,
  Sparkles,
} from 'lucide-react';
import { formatDate, formatINR, isOrderDelayed, getTodayISO } from '../lib/constants';
import { StatusBadge } from '../components/StatusBadge';
import {
  addGoldsmith,
  updateGoldsmith,
  assignGoldsmithToOrder,
  updateOrderStatus,
  reassignPendingOrdersFromGoldsmith,
} from '../services/firestoreService';

export function GoldsmithsPage({
  goldsmiths,
  orders,
  managerProfile,
  onSelectOrder,
}) {
  const [selectedGoldsmithId, setSelectedGoldsmithId] = useState(null);
  const [assignMethod, setAssignMethod] = useState('unassigned'); // 'unassigned' | 'search'
  const [selectedOrderIdForAssign, setSelectedOrderIdForAssign] = useState('');
  const [searchOrderIdInput, setSearchOrderIdInput] = useState('');
  const [targetGoldsmithId, setTargetGoldsmithId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [confirmAssignModal, setConfirmAssignModal] = useState(null);

  const [showGsModal, setShowGsModal] = useState(false);
  const [editingGs, setEditingGs] = useState(null);
  const [gsForm, setGsForm] = useState({
    fullName: '',
    mobileNumber: '',
    specialisation: 'Goldsmith — General',
    address: '',
    joiningDate: getTodayISO(),
    authUid: '',
  });

  const [reassignModalGs, setReassignModalGs] = useState(null);
  const [reassignToId, setReassignToId] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const activeGoldsmiths = useMemo(
    () => goldsmiths.filter((g) => g.status === 'Active'),
    [goldsmiths]
  );

  const unassignedOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          !o.assignedGoldsmithId &&
          o.orderStatus !== 'Delivered' &&
          o.orderStatus !== 'Completed'
      ),
    [orders]
  );

  const managerReviewOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.orderStatus === 'Completed' || o.orderStatus === 'Manager Review'
      ),
    [orders]
  );

  const goldsmithStatsMap = useMemo(() => {
    const map = {};
    goldsmiths.forEach((g) => {
      const gsOrders = orders.filter((o) => o.assignedGoldsmithId === g.id);
      const completed = gsOrders.filter(
        (o) =>
          o.orderStatus === 'Completed' ||
          o.orderStatus === 'Ready for Delivery' ||
          o.orderStatus === 'Delivered'
      ).length;
      const delayed = gsOrders.filter((o) => isOrderDelayed(o)).length;
      const pending = gsOrders.filter(
        (o) =>
          o.orderStatus !== 'Completed' &&
          o.orderStatus !== 'Ready for Delivery' &&
          o.orderStatus !== 'Delivered'
      ).length;
      map[g.id] = {
        total: gsOrders.length,
        pending,
        completed,
        delayed,
        workload: pending >= 5 ? 'High' : pending >= 2 ? 'Moderate' : 'Light',
        orders: gsOrders,
      };
    });
    return map;
  }, [goldsmiths, orders]);

  const selectedGoldsmith = goldsmiths.find((g) => g.id === selectedGoldsmithId) || null;
  const selectedGoldsmithOrders = selectedGoldsmith
    ? goldsmithStatsMap[selectedGoldsmith.id]?.orders || []
    : [];

  const orderToAssign = useMemo(() => {
    if (assignMethod === 'unassigned') {
      return unassignedOrders.find((o) => o.id === selectedOrderIdForAssign) || null;
    }
    const q = searchOrderIdInput.trim().toLowerCase();
    if (!q) return null;
    return orders.find((o) => o.orderId?.toLowerCase() === q) || null;
  }, [assignMethod, selectedOrderIdForAssign, searchOrderIdInput, unassignedOrders, orders]);

  const openAddGoldsmith = () => {
    setEditingGs(null);
    setGsForm({
      fullName: '',
      mobileNumber: '',
      specialisation: 'Goldsmith — General',
      address: '',
      joiningDate: getTodayISO(),
      authUid: '',
    });
    setShowGsModal(true);
  };

  const openEditGoldsmith = (gs) => {
    setEditingGs(gs);
    setGsForm({
      fullName: gs.fullName || '',
      mobileNumber: gs.mobileNumber || '',
      specialisation: gs.specialisation || '',
      address: gs.address || '',
      joiningDate: gs.joiningDate || getTodayISO(),
      authUid: gs.authUid || '',
    });
    setShowGsModal(true);
  };

  const handleSaveGoldsmith = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (editingGs) {
        await updateGoldsmith(editingGs.id, gsForm, managerProfile);
        setFeedback(`Updated goldsmith ${gsForm.fullName}.`);
      } else {
        await addGoldsmith(gsForm, managerProfile);
        setFeedback(`Added goldsmith ${gsForm.fullName}.`);
      }
      setShowGsModal(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleGoldsmithStatus = async (gs) => {
    const nextStatus = gs.status === 'Active' ? 'Inactive' : 'Active';
    setBusy(true);
    try {
      await updateGoldsmith(gs.id, { status: nextStatus }, managerProfile);
      setFeedback(`${gs.fullName} marked as ${nextStatus}.`);
      if (nextStatus === 'Inactive' && (goldsmithStatsMap[gs.id]?.pending || 0) > 0) {
        setReassignModalGs(gs);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReassignPending = async () => {
    const toGs = activeGoldsmiths.find((g) => g.id === reassignToId);
    if (!reassignModalGs || !toGs) return;
    setBusy(true);
    try {
      const count = await reassignPendingOrdersFromGoldsmith({
        fromGoldsmithId: reassignModalGs.id,
        toGoldsmith: toGs,
        manager: managerProfile,
      });
      setFeedback(`Reassigned ${count} pending order(s) to ${toGs.fullName}.`);
      setReassignModalGs(null);
      setReassignToId('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePrepareAssignment = () => {
    const gs = activeGoldsmiths.find((g) => g.id === targetGoldsmithId);
    if (!orderToAssign || !gs) {
      setError('Please select both an order and an active goldsmith.');
      return;
    }
    setError('');
    setConfirmAssignModal({ order: orderToAssign, goldsmith: gs, note: assignNote });
  };

  const handleConfirmAssignment = async () => {
    if (!confirmAssignModal) return;
    setBusy(true);
    try {
      await assignGoldsmithToOrder({
        orderDocId: confirmAssignModal.order.id,
        goldsmith: confirmAssignModal.goldsmith,
        note: confirmAssignModal.note,
        manager: managerProfile,
      });
      setFeedback(
        `Order ${confirmAssignModal.order.orderId} assigned to ${confirmAssignModal.goldsmith.fullName}.`
      );
      setConfirmAssignModal(null);
      setSelectedOrderIdForAssign('');
      setSearchOrderIdInput('');
      setAssignNote('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApproveReview = async (order) => {
    setBusy(true);
    try {
      await updateOrderStatus({
        orderDocId: order.id,
        newStatus: 'Ready for Delivery',
        actorName: managerProfile.fullName,
        actorUid: managerProfile.uid,
        note: 'Approved by manager after goldsmith completion',
      });
      setFeedback(`Order ${order.orderId} approved and marked Ready for Delivery.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      {/* Top Bar + Stats */}
      <div className="shrink-0 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#142B4A]">
            Goldsmiths &amp; Work Assignment
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1">
            <span>
              Total: <strong className="text-[#142B4A]">{goldsmiths.length}</strong>
            </span>
            <span>
              Active: <strong className="text-green-700">{activeGoldsmiths.length}</strong>
            </span>
            <span>
              Unassigned Orders:{' '}
              <strong className="text-amber-700">{unassignedOrders.length}</strong>
            </span>
            <span>
              Manager Review:{' '}
              <strong className="text-[#142B4A]">{managerReviewOrders.length}</strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddGoldsmith}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white text-xs font-semibold transition self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
          Add New Goldsmith
        </button>
      </div>

      {(feedback || error) && (
        <div
          className={`shrink-0 rounded-xl px-4 py-2 text-xs flex items-center justify-between ${
            error
              ? 'bg-red-50 border border-red-200 text-red-700'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{error || feedback}</span>
          <button
            type="button"
            onClick={() => {
              setError('');
              setFeedback('');
            }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Column Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-hidden">
        {/* Column 1: Goldsmith Directory */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-slate-100 font-display text-sm font-semibold text-[#142B4A]">
            Registered Goldsmiths
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2.5">
            {goldsmiths.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                <Hammer className="w-8 h-8 mx-auto mb-2 opacity-40" />
                No goldsmiths registered yet. Add a goldsmith to start assigning orders.
              </div>
            ) : (
              goldsmiths.map((gs) => {
                const st = goldsmithStatsMap[gs.id] || {
                  total: 0,
                  pending: 0,
                  completed: 0,
                  delayed: 0,
                  workload: 'Light',
                };
                const selected = selectedGoldsmithId === gs.id;
                return (
                  <div
                    key={gs.id}
                    onClick={() => setSelectedGoldsmithId(gs.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition ${
                      selected
                        ? 'border-[#D4AF37] bg-[#F3E5B0]/20 shadow-xs'
                        : 'border-slate-200 hover:border-[#142B4A]/40 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-[#142B4A]">{gs.fullName}</div>
                        <div className="text-[11px] text-slate-500">{gs.specialisation}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" /> {gs.mobileNumber}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          gs.status === 'Active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {gs.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 mt-3 pt-2.5 border-t border-slate-100 text-center text-[10px]">
                      <div>
                        <div className="font-bold text-[#142B4A]">{st.total}</div>
                        <div className="text-slate-400">Total</div>
                      </div>
                      <div>
                        <div className="font-bold text-amber-700">{st.pending}</div>
                        <div className="text-slate-400">Pending</div>
                      </div>
                      <div>
                        <div className="font-bold text-green-700">{st.completed}</div>
                        <div className="text-slate-400">Done</div>
                      </div>
                      <div>
                        <div className="font-bold text-red-600">{st.delayed}</div>
                        <div className="text-slate-400">Delayed</div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">
                        Workload:{' '}
                        <strong className="text-[#142B4A]">{st.workload}</strong>
                      </span>
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openEditGoldsmith(gs)}
                          title="Edit Goldsmith"
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-600"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleGoldsmithStatus(gs)}
                          title={gs.status === 'Active' ? 'Deactivate' : 'Activate'}
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-600"
                        >
                          {gs.status === 'Active' ? (
                            <UserX className="w-3.5 h-3.5 text-red-500" />
                          ) : (
                            <UserCheck className="w-3.5 h-3.5 text-green-600" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Column 2: Assignment Workflow */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="font-display text-sm font-semibold text-[#142B4A]">
              Assign Work to Goldsmith
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setAssignMethod('unassigned')}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                  assignMethod === 'unassigned'
                    ? 'bg-[#142B4A] text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                Unassigned
              </button>
              <button
                type="button"
                onClick={() => setAssignMethod('search')}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                  assignMethod === 'search'
                    ? 'bg-[#142B4A] text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                By Order ID
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4 text-xs">
            {assignMethod === 'unassigned' ? (
              <div>
                <label className="block font-semibold text-[#253449] mb-1">
                  Select Unassigned Order ({unassignedOrders.length})
                </label>
                <select
                  value={selectedOrderIdForAssign}
                  onChange={(e) => setSelectedOrderIdForAssign(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">-- Choose an order --</option>
                  {unassignedOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderId} — {o.orderName} ({o.customerName})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block font-semibold text-[#253449] mb-1">
                  Search by Order ID
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchOrderIdInput}
                    onChange={(e) => setSearchOrderIdInput(e.target.value)}
                    placeholder="Enter exact Order ID (e.g., JM-261216-1234)"
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
            )}

            {orderToAssign && (
              <div className="p-3.5 rounded-xl bg-[#F5F7FB] border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#142B4A]">{orderToAssign.orderId}</span>
                  <StatusBadge status={orderToAssign.orderStatus} />
                </div>
                <div className="text-[#253449] font-medium">
                  {orderToAssign.orderName} — {orderToAssign.customerName}
                </div>
                <div className="text-slate-500">
                  {orderToAssign.metalType} ({orderToAssign.metalQuality}) · {orderToAssign.quantity}g ·
                  Due: <strong>{formatDate(orderToAssign.dueDate)}</strong>
                </div>
                {orderToAssign.assignedGoldsmithName && (
                  <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Currently assigned to <strong>{orderToAssign.assignedGoldsmithName}</strong>.
                    Confirming will reassign.
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block font-semibold text-[#253449] mb-1">
                Select Active Goldsmith
              </label>
              <select
                value={targetGoldsmithId}
                onChange={(e) => setTargetGoldsmithId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="">-- Choose goldsmith --</option>
                {activeGoldsmiths.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.fullName} ({g.specialisation})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#253449] mb-1">
                Optional Instructions for Goldsmith
              </label>
              <textarea
                rows={2}
                value={assignNote}
                onChange={(e) => setAssignNote(e.target.value)}
                placeholder="Specific finishing, hallmarking, or weight instructions..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <button
              type="button"
              disabled={!orderToAssign || !targetGoldsmithId}
              onClick={handlePrepareAssignment}
              className="w-full py-2.5 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white font-semibold disabled:opacity-50 transition"
            >
              Review &amp; Confirm Assignment
            </button>
          </div>
        </div>

        {/* Column 3: Selected Goldsmith Orders + Manager Review Queue */}
        <div className="flex flex-col gap-4 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col overflow-hidden">
            <div className="shrink-0 px-4 py-3 border-b border-slate-100 font-display text-sm font-semibold text-[#142B4A]">
              {selectedGoldsmith
                ? `${selectedGoldsmith.fullName} — Assigned Work`
                : 'Select a Goldsmith to View Work'}
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
              {!selectedGoldsmith ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Click any goldsmith card on the left to inspect their assigned orders.
                </div>
              ) : selectedGoldsmithOrders.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No orders assigned to {selectedGoldsmith.fullName} yet.
                </div>
              ) : (
                selectedGoldsmithOrders.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onSelectOrder(o)}
                    className="w-full text-left p-2.5 rounded-xl bg-[#F5F7FB] hover:bg-slate-100 border border-slate-200/70 transition text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#142B4A]">{o.orderId}</span>
                      <StatusBadge status={o.orderStatus} />
                    </div>
                    <div className="font-medium text-[#253449] mt-0.5">
                      {o.orderName} ({o.quantity}g {o.metalType})
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Due: {formatDate(o.dueDate)} · {formatINR(o.finalAmount)}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Manager Review Queue */}
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-emerald-200/80 shadow-xs flex flex-col overflow-hidden">
            <div className="shrink-0 px-4 py-3 border-b border-emerald-100 bg-emerald-50/50 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-700" />
              <span className="font-display text-sm font-semibold text-emerald-900">
                Manager Review ({managerReviewOrders.length})
              </span>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
              {managerReviewOrders.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No completed orders awaiting manager approval.
                </div>
              ) : (
                managerReviewOrders.map((o) => (
                  <div
                    key={o.id}
                    className="p-3 rounded-xl bg-emerald-50/40 border border-emerald-200 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#142B4A]">{o.orderId}</span>
                      <StatusBadge status={o.orderStatus} />
                    </div>
                    <div className="text-[#253449]">
                      {o.orderName} by <strong>{o.assignedGoldsmithName || 'Goldsmith'}</strong>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApproveReview(o)}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                      >
                        Approve → Ready for Delivery
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectOrder(o)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium"
                      >
                        View
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Goldsmith Modal */}
      {showGsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/60 p-4">
          <form
            onSubmit={handleSaveGoldsmith}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#142B4A] text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {editingGs ? 'Edit Goldsmith' : 'Add New Goldsmith'}
              </h3>
              <button type="button" onClick={() => setShowGsModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={gsForm.fullName}
                  onChange={(e) => setGsForm({ ...gsForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={gsForm.mobileNumber}
                  onChange={(e) => setGsForm({ ...gsForm, mobileNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Specialisation *</label>
                <input
                  type="text"
                  required
                  value={gsForm.specialisation}
                  onChange={(e) => setGsForm({ ...gsForm, specialisation: e.target.value })}
                  placeholder="e.g., Bridal Necklaces, Rings, Filigree"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Joining Date</label>
                <input
                  type="date"
                  value={gsForm.joiningDate}
                  onChange={(e) => setGsForm({ ...gsForm, joiningDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Address (Optional)</label>
                <input
                  type="text"
                  value={gsForm.address}
                  onChange={(e) => setGsForm({ ...gsForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Firebase Auth UID (Optional — for Goldsmith Workbench login)
                </label>
                <input
                  type="text"
                  value={gsForm.authUid}
                  onChange={(e) => setGsForm({ ...gsForm, authUid: e.target.value })}
                  placeholder="Optional Firebase User UID"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowGsModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#142B4A] text-white text-xs font-semibold"
              >
                {busy ? 'Saving...' : 'Save Goldsmith'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assignment Confirmation Modal */}
      {confirmAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/65 p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#D4AF37]/30 overflow-hidden">
            <div className="px-5 py-4 bg-[#142B4A] text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Confirm Goldsmith Assignment</h3>
              <button type="button" onClick={() => setConfirmAssignModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-[#F5F7FB] p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block">Order ID</span>
                  <span className="font-bold text-[#142B4A]">{confirmAssignModal.order.orderId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Order Name</span>
                  <span className="font-semibold">{confirmAssignModal.order.orderName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Customer</span>
                  <span className="font-semibold">{confirmAssignModal.order.customerName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Metal &amp; Qty</span>
                  <span className="font-semibold">
                    {confirmAssignModal.order.metalType} ({confirmAssignModal.order.quantity}g)
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Due Date</span>
                  <span className="font-semibold">{formatDate(confirmAssignModal.order.dueDate)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Selected Goldsmith</span>
                  <span className="font-bold text-[#142B4A]">
                    {confirmAssignModal.goldsmith.fullName}
                  </span>
                </div>
              </div>
              {confirmAssignModal.order.designImage && (
                <img
                  src={confirmAssignModal.order.designImage}
                  alt="Design"
                  className="w-24 h-24 object-contain rounded-lg border border-slate-200 mx-auto"
                />
              )}
              {confirmAssignModal.note && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <strong>Instructions:</strong> {confirmAssignModal.note}
                </div>
              )}
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAssignModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmAssignment}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#142B4A] text-white text-xs font-semibold"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                {busy ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Pending Orders Modal on Deactivation */}
      {reassignModalGs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/65 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-[#142B4A] text-white flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#D4AF37]" />
              <h3 className="font-display text-base font-bold">Reassign Pending Orders</h3>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p>
                <strong>{reassignModalGs.fullName}</strong> has been deactivated and still has{' '}
                <strong>{goldsmithStatsMap[reassignModalGs.id]?.pending}</strong> pending order(s).
                Select another active goldsmith to transfer them:
              </p>
              <select
                value={reassignToId}
                onChange={(e) => setReassignToId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="">-- Select Active Goldsmith --</option>
                {activeGoldsmiths
                  .filter((g) => g.id !== reassignModalGs.id)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.fullName} ({g.specialisation})
                    </option>
                  ))}
              </select>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignModalGs(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              >
                Skip for Now
              </button>
              <button
                type="button"
                disabled={busy || !reassignToId}
                onClick={handleReassignPending}
                className="px-4 py-2 rounded-xl bg-[#142B4A] text-white text-xs font-semibold disabled:opacity-50"
              >
                Reassign All Pending
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
