import React, { useMemo, useState } from 'react';
import {
  Search,
  ClipboardList,
  Eye,
  PlusCircle,
  Filter,
} from 'lucide-react';
import {
  METAL_TYPES,
  ORDER_STATUSES,
  formatINR,
  formatDate,
  isOrderDelayed,
  getOverdueDays,
} from '../lib/constants';
import { StatusBadge } from '../components/StatusBadge';

export function OrderListPage({
  orders,
  goldsmiths,
  initialStatusFilter = 'All',
  onSelectOrder,
  onNavigatePlaceOrder,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [metalFilter, setMetalFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [goldsmithFilter, setGoldsmithFilter] = useState('All');
  const [dueDateFilter, setDueDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'dueDate'

  // Sync if parent passes a new filter from Dashboard card click
  React.useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const filteredOrders = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    let list = orders.filter((order) => {
      if (term) {
        const matchId = order.orderId?.toLowerCase().includes(term);
        const matchName = order.customerName?.toLowerCase().includes(term);
        const matchPhone = order.mobileNumber?.toLowerCase().includes(term);
        const matchOrderName = order.orderName?.toLowerCase().includes(term);
        if (!matchId && !matchName && !matchPhone && !matchOrderName) return false;
      }

      if (metalFilter !== 'All' && order.metalType !== metalFilter) return false;

      if (statusFilter === 'Pending') {
        if (
          order.orderStatus === 'Completed' ||
          order.orderStatus === 'Ready for Delivery' ||
          order.orderStatus === 'Delivered'
        ) {
          return false;
        }
      } else if (statusFilter === 'Delayed') {
        if (!isOrderDelayed(order)) return false;
      } else if (statusFilter !== 'All' && order.orderStatus !== statusFilter) {
        return false;
      }

      if (goldsmithFilter === 'Unassigned') {
        if (order.assignedGoldsmithId) return false;
      } else if (
        goldsmithFilter !== 'All' &&
        order.assignedGoldsmithId !== goldsmithFilter
      ) {
        return false;
      }

      if (dueDateFilter && order.dueDate !== dueDateFilter) return false;

      return true;
    });

    if (sortBy === 'oldest') {
      list = [...list].reverse();
    } else if (sortBy === 'dueDate') {
      list = [...list].sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1));
    }

    return list;
  }, [orders, searchTerm, metalFilter, statusFilter, goldsmithFilter, dueDateFilter, sortBy]);

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      {/* Header + Filters */}
      <div className="shrink-0 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="font-display text-xl font-bold text-[#142B4A]">Order List</h1>
            <p className="text-xs text-slate-500">
              Showing {filteredOrders.length} of {orders.length} total orders
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigatePlaceOrder}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white text-xs font-semibold transition self-start sm:self-auto"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
            Place New Order
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Order ID, Customer, or Mobile..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 focus:border-[#142B4A]"
            />
          </div>

          <select
            value={metalFilter}
            onChange={(e) => setMetalFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Metals</option>
            {METAL_TYPES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending (Active)</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={goldsmithFilter}
            onChange={(e) => setGoldsmithFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Goldsmiths</option>
            <option value="Unassigned">Unassigned</option>
            {goldsmiths.map((g) => (
              <option key={g.id} value={g.id}>
                {g.fullName}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <input
              type="date"
              value={dueDateFilter}
              onChange={(e) => setDueDateFilter(e.target.value)}
              title="Filter by Due Date"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="dueDate">Due Date</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Area */}
      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
        <div className="flex-1 overflow-auto custom-scrollbar">
          {filteredOrders.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-10 text-center">
              <ClipboardList className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-sm font-semibold text-slate-600">No matching orders found</p>
              <p className="text-xs text-slate-400 mt-1">
                {orders.length === 0
                  ? 'Place your first order to populate the order list.'
                  : 'Try adjusting your search or filter criteria.'}
              </p>
              {(searchTerm || metalFilter !== 'All' || statusFilter !== 'All' || goldsmithFilter !== 'All' || dueDateFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setMetalFilter('All');
                    setStatusFilter('All');
                    setGoldsmithFilter('All');
                    setDueDateFilter('');
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-[#142B4A]"
                >
                  <Filter className="w-3.5 h-3.5" />
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F5F7FB] sticky top-0 z-10 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-3">Order Name</th>
                  <th className="py-3 px-3">Customer Name</th>
                  <th className="py-3 px-3">Mobile</th>
                  <th className="py-3 px-3">Metal</th>
                  <th className="py-3 px-3">Quality</th>
                  <th className="py-3 px-3 text-right">Qty</th>
                  <th className="py-3 px-3 text-right">Final Amount</th>
                  <th className="py-3 px-3">Order Date</th>
                  <th className="py-3 px-3">Due Date</th>
                  <th className="py-3 px-3">Assigned Goldsmith</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOrders.map((order) => {
                  const delayed = isOrderDelayed(order);
                  const overdueDays = delayed ? getOverdueDays(order.dueDate) : 0;
                  return (
                    <tr
                      key={order.id}
                      onClick={() => onSelectOrder(order)}
                      className={`cursor-pointer transition ${
                        delayed ? 'bg-red-50/30 hover:bg-red-50/60' : 'hover:bg-[#F5F7FB]'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-[#142B4A] whitespace-nowrap">
                        {order.orderId}
                      </td>
                      <td className="py-3 px-3 font-medium text-[#253449]">{order.orderName}</td>
                      <td className="py-3 px-3 font-medium">{order.customerName}</td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                        {order.mobileNumber}
                      </td>
                      <td className="py-3 px-3">{order.metalType}</td>
                      <td className="py-3 px-3">{order.metalQuality}</td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        {order.quantity} {order.quantityUnit || 'g'}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#142B4A] whitespace-nowrap">
                        {formatINR(order.finalAmount)}
                      </td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                        {formatDate(order.orderDate)}
                      </td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                        {formatDate(order.dueDate)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {order.assignedGoldsmithName || (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={order.orderStatus} overdueDays={overdueDays} />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectOrder(order);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#142B4A]/10 hover:bg-[#142B4A] text-[#142B4A] hover:text-white text-[11px] font-semibold transition"
                        >
                          <Eye className="w-3 h-3" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
