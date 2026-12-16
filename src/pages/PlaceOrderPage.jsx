import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Upload,
  Image as ImageIcon,
  X,
  AlertCircle,
  Save,
  ArrowLeft,
  Sparkles,
  IndianRupee,
} from 'lucide-react';
import {
  METAL_TYPES,
  METAL_QUALITIES,
  formatINR,
  getTodayISO,
} from '../lib/constants';
import {
  generateUniqueOrderId,
  createOrder,
  compressImageToDataUrl,
} from '../services/firestoreService';

const DRAFT_KEY = 'jm_place_order_draft_v1';

export function PlaceOrderPage({
  managerProfile,
  metalRates,
  onOrderCreated,
  onCancel,
}) {
  const defaultDueDate = useMemo(() => {
    const days = managerProfile?.orderSettings?.defaultDueDays ?? 7;
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }, [managerProfile]);

  const [orderId, setOrderId] = useState('Generating...');
  const [orderName, setOrderName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [orderDate, setOrderDate] = useState(getTodayISO());
  const [dueDate, setDueDate] = useState(defaultDueDate);

  const [metalType, setMetalType] = useState('Gold');
  const [metalQuality, setMetalQuality] = useState('22K');
  const [customQuality, setCustomQuality] = useState('');
  const [quantity, setQuantity] = useState('');
  const [ratePerGram, setRatePerGram] = useState('');
  const [rateManuallyEdited, setRateManuallyEdited] = useState(false);

  const [makingCharges, setMakingCharges] = useState('');
  const [wastageCharges, setWastageCharges] = useState('');
  const [labourCharges, setLabourCharges] = useState('');
  const [otherCharges, setOtherCharges] = useState('');
  const [discount, setDiscount] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');

  const [designImage, setDesignImage] = useState('');
  const [selectedDesignName, setSelectedDesignName] = useState('');

  const [specialInstructions, setSpecialInstructions] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  const [error, setError] = useState('');
  const [draftSavedMsg, setDraftSavedMsg] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Generate unique Order ID on mount
  useEffect(() => {
    let mounted = true;
    generateUniqueOrderId().then((id) => {
      if (mounted) setOrderId(id);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Load draft if present
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.orderName) setOrderName(d.orderName);
        if (d.customerName) setCustomerName(d.customerName);
        if (d.mobileNumber) setMobileNumber(d.mobileNumber);
        if (d.metalType) setMetalType(d.metalType);
        if (d.metalQuality) setMetalQuality(d.metalQuality);
        if (d.quantity) setQuantity(d.quantity);
        if (d.makingCharges) setMakingCharges(d.makingCharges);
        if (d.specialInstructions) setSpecialInstructions(d.specialInstructions);
      }
    } catch {
      // Ignore draft parse error
    }
  }, []);

  // Sync metal quality list when metalType changes
  const availableQualities = METAL_QUALITIES[metalType] || ['Custom'];
  const effectiveQuality =
    metalQuality === 'Custom' ? customQuality.trim() || 'Custom' : metalQuality;

  // Auto-load configured rate from Firestore metalRates
  useEffect(() => {
    if (rateManuallyEdited) return;
    const match = metalRates.find(
      (r) =>
        r.metalType?.toLowerCase() === metalType.toLowerCase() &&
        r.quality?.toLowerCase() === effectiveQuality.toLowerCase()
    );
    if (match) {
      setRatePerGram(String(match.ratePerGram));
    } else {
      setRatePerGram('');
    }
  }, [metalType, effectiveQuality, metalRates, rateManuallyEdited]);

  // Automatic cost calculation
  const qtyNum = Math.max(0, Number(quantity) || 0);
  const rateNum = Math.max(0, Number(ratePerGram) || 0);
  const metalCost = qtyNum * rateNum;
  const makingNum = Math.max(0, Number(makingCharges) || 0);
  const wastageNum = Math.max(0, Number(wastageCharges) || 0);
  const labourNum = Math.max(0, Number(labourCharges) || 0);
  const otherNum = Math.max(0, Number(otherCharges) || 0);
  const discountNum = Math.max(0, Number(discount) || 0);

  const finalEstimatedAmount = Math.max(
    0,
    metalCost + makingNum + wastageNum + labourNum + otherNum - discountNum
  );

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setDesignImage(dataUrl);
      setSelectedDesignName(file.name);
      setError('');
    } catch {
      setError('Could not process the selected image. Please choose a valid JPG or PNG file.');
    }
  };

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          orderName,
          customerName,
          mobileNumber,
          metalType,
          metalQuality,
          quantity,
          makingCharges,
          specialInstructions,
        })
      );
      setDraftSavedMsg('Draft saved locally.');
      setTimeout(() => setDraftSavedMsg(''), 3000);
    } catch {
      setError('Failed to save draft.');
    }
  };

  const validateForm = () => {
    if (!orderName.trim()) return 'Please enter an Order Name (e.g., Gold Chain).';
    if (!customerName.trim()) return 'Customer Name is required.';
    const cleanPhone = mobileNumber.replace(/\D/g, '');
    if (cleanPhone.length < 10 || cleanPhone.length > 13) {
      return 'Please enter a valid 10-digit mobile number.';
    }
    if (!orderDate) return 'Order Date is required.';
    if (!dueDate) return 'Due Date is required.';
    if (dueDate < orderDate) return 'Due Date cannot be earlier than the Order Date.';
    if (!quantity || Number(quantity) <= 0) return 'Quantity (grams) must be greater than 0.';
    if (ratePerGram === '' || Number(ratePerGram) < 0) {
      return 'Please enter a valid Metal Rate per gram (or configure rates in Settings).';
    }
    return '';
  };

  const handlePlaceOrderClick = (e) => {
    e.preventDefault();
    const validationErr = validateForm();
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError('');
    setShowConfirmModal(true);
  };

  const handleConfirmOrder = async () => {
    setSubmitting(true);
    setError('');
    try {
      await createOrder(
        {
          orderId,
          orderName: orderName.trim(),
          customerName: customerName.trim(),
          mobileNumber: mobileNumber.trim(),
          metalType,
          metalQuality: effectiveQuality,
          quantity: qtyNum,
          quantityUnit: 'g',
          appliedRatePerGram: rateNum,
          metalCost,
          makingCharges: makingNum,
          wastageCharges: wastageNum,
          labourCharges: labourNum,
          otherCharges: otherNum,
          discount: discountNum,
          estimatedAmount: finalEstimatedAmount,
          finalAmount: finalEstimatedAmount,
          advancePaid: Math.max(0, Number(advancePaid) || 0),
          designImage: designImage || '',
          specialInstructions: specialInstructions.trim(),
          orderNotes: orderNotes.trim(),
          orderDate,
          dueDate,
          orderStatus: managerProfile?.orderSettings?.defaultOrderStatus || 'Order Created',
        },
        managerProfile
      );
      localStorage.removeItem(DRAFT_KEY);
      setShowConfirmModal(false);
      onOrderCreated();
    } catch (err) {
      setError(err.message || 'Failed to save order to Firestore.');
      setShowConfirmModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 focus:border-[#142B4A] bg-white';
  const labelCls = 'block text-[11px] font-semibold text-[#253449] mb-0.5';

  return (
    <form
      onSubmit={handlePlaceOrderClick}
      className="h-full flex flex-col gap-2.5 overflow-hidden"
    >
      {/* Compact Header Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl px-4 py-2.5 border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-lg font-bold text-[#142B4A]">Place New Order</h1>
          <span className="hidden sm:inline text-[11px] text-slate-400">
            Auto-calculated INR estimate &amp; direct Firestore order creation
          </span>
        </div>

        <div className="flex items-center gap-2">
          {draftSavedMsg && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-50 text-green-700 text-[11px] font-medium border border-green-200">
              <CheckCircle2 className="w-3 h-3" />
              {draftSavedMsg}
            </span>
          )}
          {error && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-[11px] font-medium border border-red-200 max-w-xs truncate">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {error}
            </span>
          )}
        </div>
      </div>

      {/* Main Single-Screen Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
        {/* Left Form Column (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-2.5 min-h-0 justify-between">
          {/* SECTION A: ORDER INFORMATION */}
          <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs px-4 py-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#142B4A] pb-1.5 mb-2.5 border-b border-slate-100">
              Order Information
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <div>
                <label className={labelCls}>Order ID</label>
                <input
                  type="text"
                  readOnly
                  value={orderId}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F5F7FB] border border-slate-200 text-xs font-bold text-[#142B4A] cursor-not-allowed"
                />
              </div>

              <div>
                <label className={labelCls}>
                  Order Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={orderName}
                  onChange={(e) => setOrderName(e.target.value)}
                  placeholder="Gold Chain"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  Customer Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10-digit no."
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Order Date</label>
                <input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  Due Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  min={orderDate}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          {/* SECTION B: METAL DETAILS & CHARGES */}
          <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs px-4 py-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#142B4A] pb-1.5 mb-2.5 border-b border-slate-100">
              Metal Details &amp; Charges
            </h2>
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className={labelCls}>Metal Type</label>
                  <select
                    value={metalType}
                    onChange={(e) => {
                      const nextMetal = e.target.value;
                      setMetalType(nextMetal);
                      setMetalQuality((METAL_QUALITIES[nextMetal] || ['Custom'])[0]);
                      setRateManuallyEdited(false);
                    }}
                    className={inputCls}
                  >
                    {METAL_TYPES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Quality / Purity</label>
                  <select
                    value={metalQuality}
                    onChange={(e) => {
                      setMetalQuality(e.target.value);
                      setRateManuallyEdited(false);
                    }}
                    className={inputCls}
                  >
                    {availableQualities.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>
                    Quantity (g) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="0.000 g"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    Rate (₹ / g) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={ratePerGram}
                    onChange={(e) => {
                      setRatePerGram(e.target.value);
                      setRateManuallyEdited(true);
                    }}
                    placeholder="0.00"
                    className={inputCls}
                  />
                </div>
              </div>

              {metalQuality === 'Custom' && (
                <div>
                  <input
                    type="text"
                    value={customQuality}
                    onChange={(e) => {
                      setCustomQuality(e.target.value);
                      setRateManuallyEdited(false);
                    }}
                    placeholder="Custom Purity / Quality (e.g., Rose Gold 18K, Antique 916)"
                    className={inputCls}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div>
                  <label className={labelCls}>Making (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={makingCharges}
                    onChange={(e) => setMakingCharges(e.target.value)}
                    placeholder="0.00"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Wastage (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={wastageCharges}
                    onChange={(e) => setWastageCharges(e.target.value)}
                    placeholder="0.00"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Labour (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={labourCharges}
                    onChange={(e) => setLabourCharges(e.target.value)}
                    placeholder="0.00"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Other (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={otherCharges}
                    onChange={(e) => setOtherCharges(e.target.value)}
                    placeholder="0.00"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Discount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder="0.00"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Advance Paid (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={advancePaid}
                    onChange={(e) => setAdvancePaid(e.target.value)}
                    placeholder="0.00"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* SECTION C & D: UPLOAD IMAGE ONLY + ADDITIONAL INFO */}
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {/* Design Image (Upload Only) */}
            <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs px-4 py-3 flex flex-col justify-between">
              <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-slate-100">
                <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#142B4A]">
                  Design Image
                </h2>
                {designImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setDesignImage('');
                      setSelectedDesignName('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:underline"
                  >
                    <X className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>

              <div className="flex-1 flex items-center gap-3">
                <div className="w-20 h-20 shrink-0 rounded-xl bg-[#F5F7FB] border border-slate-200 flex items-center justify-center overflow-hidden">
                  {designImage ? (
                    <img
                      src={designImage}
                      alt="Uploaded design"
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <ImageIcon className="w-7 h-7 text-slate-300" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white text-xs font-semibold cursor-pointer transition shadow-xs">
                    <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{designImage ? 'Replace Image' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-slate-500 mt-1.5 truncate">
                    {selectedDesignName
                      ? selectedDesignName
                      : 'Upload JPG, PNG, or WEBP directly from your device.'}
                  </p>
                </div>
              </div>
            </section>

            {/* Additional Information */}
            <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs px-4 py-3 flex flex-col justify-between">
              <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#142B4A] pb-1.5 mb-2 border-b border-slate-100">
                Additional Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                <div className="flex flex-col">
                  <label className={labelCls}>Special Instructions</label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Finishing, stones, engraving..."
                    className={`${inputCls} resize-none flex-1`}
                  />
                </div>
                <div className="flex flex-col">
                  <label className={labelCls}>Order Notes</label>
                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Internal shop notes..."
                    className={`${inputCls} resize-none flex-1`}
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Right Summary & Action Column (4 cols) */}
        <div className="lg:col-span-4 bg-[#0D1B2A] text-white rounded-xl p-4 flex flex-col justify-between border border-[#D4AF37]/40 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-[#F3E5B0] text-xs font-semibold uppercase tracking-wider pb-2.5 mb-3 border-b border-white/15">
              <IndianRupee className="w-4 h-4 text-[#D4AF37]" />
              Live Cost Breakdown
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">
                  Metal Cost ({qtyNum || 0}g × {formatINR(rateNum)})
                </span>
                <span className="font-semibold">{formatINR(metalCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">+ Making Charges</span>
                <span>{formatINR(makingNum)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">+ Wastage Charges</span>
                <span>{formatINR(wastageNum)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">+ Labour Charges</span>
                <span>{formatINR(labourNum)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">+ Other Charges</span>
                <span>{formatINR(otherNum)}</span>
              </div>
              <div className="flex justify-between text-amber-300">
                <span>- Discount</span>
                <span>-{formatINR(discountNum)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-white/15">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#F3E5B0]">
                Final Estimated Amount
              </div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-[#D4AF37] mt-0.5">
                {formatINR(finalEstimatedAmount)}
              </div>
              {Number(advancePaid) > 0 && (
                <div className="text-[11px] text-slate-300 mt-1">
                  Remaining Balance:{' '}
                  <strong className="text-white">
                    {formatINR(Math.max(0, finalEstimatedAmount - Number(advancePaid)))}
                  </strong>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-3 py-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-xs font-medium text-white transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-[#142B4A] hover:bg-[#142B4A]/80 text-xs font-semibold text-[#F3E5B0] transition"
              >
                <Save className="w-3.5 h-3.5" />
                Save Draft
              </button>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#c59f2c] text-[#0D1B2A] text-sm font-bold shadow-sm transition"
            >
              <Sparkles className="w-4 h-4" />
              Place Order
            </button>
          </div>
        </div>
      </div>

      {/* STEP 2 & 3: ORDER CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/65 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-[#D4AF37]/30 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-[#142B4A] text-white flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold">Order Confirmation</h3>
                <p className="text-xs text-[#F3E5B0]">
                  Please verify all order details before confirming.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar space-y-4 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#F5F7FB] p-4 rounded-xl border border-slate-200">
                <div>
                  <div className="text-[11px] text-slate-500">Order ID</div>
                  <div className="font-bold text-[#142B4A]">{orderId}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Order Name</div>
                  <div className="font-semibold">{orderName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Customer Name</div>
                  <div className="font-semibold">{customerName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Mobile Number</div>
                  <div className="font-semibold">{mobileNumber}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Metal &amp; Quality</div>
                  <div className="font-semibold">
                    {metalType} ({effectiveQuality})
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Quantity</div>
                  <div className="font-semibold">{qtyNum} g</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Rate per Gram</div>
                  <div className="font-semibold">{formatINR(rateNum)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Making + Additional</div>
                  <div className="font-semibold">
                    {formatINR(makingNum + wastageNum + labourNum + otherNum)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Due Date</div>
                  <div className="font-semibold text-[#142B4A]">{dueDate}</div>
                </div>
              </div>

              {designImage && (
                <div className="flex items-center gap-4 p-3 rounded-xl border border-slate-200">
                  <img
                    src={designImage}
                    alt="Order design"
                    className="w-20 h-20 object-contain rounded-lg bg-[#F5F7FB] p-1"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#142B4A]">Uploaded Design</div>
                    <div className="text-xs text-slate-500">
                      {selectedDesignName || 'Uploaded Image'}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between p-4 rounded-xl bg-[#0D1B2A] text-white">
                <span className="text-sm font-medium text-[#F3E5B0]">
                  Final Estimated Amount
                </span>
                <span className="font-display text-2xl font-bold text-[#D4AF37]">
                  {formatINR(finalEstimatedAmount)}
                </span>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowConfirmModal(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-sm font-medium text-slate-700"
              >
                <ArrowLeft className="w-4 h-4" />
                Go Back and Edit
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmOrder}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white text-sm font-semibold disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
                {submitting ? 'Saving Order...' : 'Confirm Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
