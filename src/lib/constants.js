export const METAL_TYPES = ['Gold', 'Silver', 'Copper', 'Other'];

export const METAL_QUALITIES = {
  Gold: ['24K', '22K', '20K', '18K', '14K', 'Custom'],
  Silver: ['999', '925', '900', 'Custom'],
  Copper: ['Pure', 'Alloy', 'Custom'],
  Other: ['Custom'],
};

export const ORDER_STATUSES = [
  'Order Created',
  'Assigned to Goldsmith',
  'In Production',
  'Completed',
  'Manager Review',
  'Ready for Delivery',
  'Delivered',
  'Delayed',
];

export const PAYMENT_STATUSES = ['Unpaid', 'Partially Paid', 'Paid'];

export const NOTIFICATION_TYPES = [
  'Order Created',
  'Order Assigned',
  'Goldsmith Started Production',
  'Goldsmith Completed Work',
  'Order Approaching Due Date',
  'Order Delayed',
  'Manager Review Required',
  'Order Ready for Delivery',
  'Order Delivered',
  'Payment/Billing Updates',
];

export const STATUS_BADGE_STYLES = {
  'Order Created': 'bg-slate-100 text-slate-700 border-slate-200',
  'Assigned to Goldsmith': 'bg-blue-50 text-blue-700 border-blue-200',
  'In Production': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Completed: 'bg-teal-50 text-teal-700 border-teal-200',
  'Manager Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'Ready for Delivery': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Delivered: 'bg-green-100 text-green-800 border-green-200',
  Delayed: 'bg-red-50 text-red-700 border-red-200',
};

export const PAYMENT_BADGE_STYLES = {
  Unpaid: 'bg-red-50 text-red-700 border-red-200',
  'Partially Paid': 'bg-amber-50 text-amber-800 border-amber-200',
  Paid: 'bg-green-50 text-green-700 border-green-200',
};

export function formatINR(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = typeof dateVal === 'string' ? new Date(dateVal) : dateVal?.toDate ? dateVal.toDate() : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateVal) {
  if (!dateVal) return '—';
  const d = typeof dateVal === 'string' ? new Date(dateVal) : dateVal?.toDate ? dateVal.toDate() : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isOrderDelayed(order) {
  if (!order) return false;
  if (order.orderStatus === 'Delivered' || order.orderStatus === 'Ready for Delivery' || order.orderStatus === 'Completed') {
    return false;
  }
  if (!order.dueDate) return false;
  const today = getTodayISO();
  return order.dueDate < today;
}

export function getOverdueDays(dueDate) {
  if (!dueDate) return 0;
  const today = new Date(getTodayISO());
  const due = new Date(dueDate);
  const diff = Math.floor((today - due) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export function getDaysUntilDue(dueDate) {
  if (!dueDate) return null;
  const today = new Date(getTodayISO());
  const due = new Date(dueDate);
  return Math.floor((due - today) / (1000 * 60 * 60 * 24));
}

export const DESIGN_CATEGORIES = [
  'All',
  'Rings',
  'Chains',
  'Necklaces',
  'Bracelets',
  'Earrings',
  'Bangles',
  'Other',
];

function makeSvgDesign(title, motifSvg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#142B4A"/>
        <stop offset="100%" stop-color="#0D1B2A"/>
      </linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F3E5B0"/>
        <stop offset="50%" stop-color="#D4AF37"/>
        <stop offset="100%" stop-color="#B0891E"/>
      </linearGradient>
    </defs>
    <rect width="240" height="240" rx="18" fill="url(#bg)"/>
    <rect x="10" y="10" width="220" height="220" rx="14" fill="none" stroke="#D4AF37" stroke-opacity="0.35" stroke-width="1.5"/>
    ${motifSvg}
    <text x="120" y="212" text-anchor="middle" fill="#F3E5B0" font-family="Georgia, serif" font-size="12" letter-spacing="1">${title}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PREDEFINED_DESIGNS = [
  {
    id: 'des-ring-solitaire',
    name: 'Royal Solitaire Ring',
    category: 'Rings',
    imageUrl: makeSvgDesign(
      'ROYAL SOLITAIRE RING',
      `<circle cx="120" cy="122" r="46" fill="none" stroke="url(#gold)" stroke-width="8"/>
       <polygon points="120,50 138,70 120,86 102,70" fill="#F3E5B0" stroke="#D4AF37" stroke-width="2"/>`
    ),
  },
  {
    id: 'des-chain-rope',
    name: 'Heritage Rope Chain',
    category: 'Chains',
    imageUrl: makeSvgDesign(
      'HERITAGE ROPE CHAIN',
      `<path d="M55,65 C55,155 185,155 185,65" fill="none" stroke="url(#gold)" stroke-width="7" stroke-dasharray="10 4" stroke-linecap="round"/>
       <path d="M68,65 C68,140 172,140 172,65" fill="none" stroke="#F3E5B0" stroke-width="2.5" stroke-opacity="0.7"/>`
    ),
  },
  {
    id: 'des-necklace-bridal',
    name: 'Maharani Bridal Necklace',
    category: 'Necklaces',
    imageUrl: makeSvgDesign(
      'MAHARANI NECKLACE',
      `<path d="M50,60 Q120,165 190,60" fill="none" stroke="url(#gold)" stroke-width="6"/>
       <circle cx="120" cy="116" r="10" fill="url(#gold)"/>
       <circle cx="92" cy="108" r="6" fill="#F3E5B0"/>
       <circle cx="148" cy="108" r="6" fill="#F3E5B0"/>
       <polygon points="120,128 128,144 120,156 112,144" fill="#D4AF37"/>`
    ),
  },
  {
    id: 'des-bracelet-kada',
    name: 'Classic Gold Kada',
    category: 'Bracelets',
    imageUrl: makeSvgDesign(
      'CLASSIC GOLD KADA',
      `<ellipse cx="120" cy="112" rx="58" ry="38" fill="none" stroke="url(#gold)" stroke-width="10"/>
       <ellipse cx="120" cy="112" rx="58" ry="38" fill="none" stroke="#F3E5B0" stroke-width="1.5" stroke-dasharray="4 6"/>`
    ),
  },
  {
    id: 'des-earrings-jhumka',
    name: 'Temple Jhumka Earrings',
    category: 'Earrings',
    imageUrl: makeSvgDesign(
      'TEMPLE JHUMKA',
      `<circle cx="90" cy="76" r="8" fill="url(#gold)"/>
       <path d="M72,124 Q90,86 108,124 Z" fill="url(#gold)"/>
       <circle cx="150" cy="76" r="8" fill="url(#gold)"/>
       <path d="M132,124 Q150,86 168,124 Z" fill="url(#gold)"/>`
    ),
  },
  {
    id: 'des-bangle-filigree',
    name: 'Filigree Kangana Bangle',
    category: 'Bangles',
    imageUrl: makeSvgDesign(
      'FILIGREE BANGLE',
      `<circle cx="120" cy="112" r="50" fill="none" stroke="url(#gold)" stroke-width="9"/>
       <circle cx="120" cy="112" r="42" fill="none" stroke="#F3E5B0" stroke-width="2" stroke-dasharray="3 5"/>`
    ),
  },
  {
    id: 'des-other-pendant',
    name: 'Custom Medallion Pendant',
    category: 'Other',
    imageUrl: makeSvgDesign(
      'CUSTOM MEDALLION',
      `<line x1="120" y1="44" x2="120" y2="74" stroke="#F3E5B0" stroke-width="3"/>
       <circle cx="120" cy="114" r="38" fill="none" stroke="url(#gold)" stroke-width="7"/>
       <polygon points="120,88 134,114 120,140 106,114" fill="url(#gold)"/>`
    ),
  },
];
