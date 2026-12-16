import React from 'react';
import { STATUS_BADGE_STYLES, PAYMENT_BADGE_STYLES } from '../lib/constants';

export function StatusBadge({ status, overdueDays = 0 }) {
  const effectiveStatus = overdueDays > 0 && status !== 'Delivered' && status !== 'Completed' && status !== 'Ready for Delivery'
    ? 'Delayed'
    : status;
  const cls = STATUS_BADGE_STYLES[effectiveStatus] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${cls}`}>
      {effectiveStatus}
      {overdueDays > 0 && effectiveStatus === 'Delayed' ? ` (${overdueDays}d)` : ''}
    </span>
  );
}

export function PaymentBadge({ status }) {
  const cls = PAYMENT_BADGE_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${cls}`}>
      {status || 'Unpaid'}
    </span>
  );
}
