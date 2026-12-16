import React, { useMemo } from 'react';
import {
  ShoppingBag,
  CheckCircle2,
  Clock,
  AlertTriangle,
  PlusCircle,
  ClipboardList,
  Hammer,
  Bell,
  CalendarClock,
  ArrowRight,
} from 'lucide-react';
import {
  formatINR,
  formatDate,
  isOrderDelayed,
  getOverdueDays,
  getDaysUntilDue,
} from '../lib/constants';
import { StatusBadge } from '../components/StatusBadge';

export function DashboardPage({
  managerProfile,
  orders,
  unreadNotificationsCount,
  onNavigate,
  onOpenOrderListWithFilter,
  onSelectOrder,
}) {
  const stats = useMemo(() => {
    const total = orders.length;
    const completed = orders.filter(
      (o) =>
        o.orderStatus === 'Completed' ||
        o.orderStatus === 'Ready for Delivery' ||
        o.orderStatus === 'Delivered'
    ).length;
    const delayed = orders.filter((o) => isOrderDelayed(o)).length;
    const pending = orders.filter(
      (o) =>
        o.orderStatus !== 'Completed' &&
        o.orderStatus !== 'Ready for Delivery' &&
        o.orderStatus !== 'Delivered'
    ).length;
    return { total, completed, pending, delayed };
  }, [orders]);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const delayedOrders = useMemo(
    () =>
      orders
        .filter((o) => isOrderDelayed(o))
        .sort((a, b) => getOverdueDays(b.dueDate) - getOverdueDays(a.dueDate)),
    [orders]
  );

  const upcomingDeadlines = useMemo(
    () =>
      orders
        .filter((o) => {
          if (
            o.orderStatus === 'Delivered' ||
            o.orderStatus === 'Completed' ||
            o.orderStatus === 'Ready for Delivery' ||
            isOrderDelayed(o)
          ) {
            return false;
          }
          const days = getDaysUntilDue(o.dueDate);
          return days !== null && days >= 0 && days <= 5;
        })
        .sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1)),
    [orders]
  );

  return (
    <div className="h-full flex flex-col gap-4 overflow-hidden">
      {/* Welcome Banner + Quick Actions */}
      <div className="shrink-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white rounded-2xl px-5 py-4 border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#142B4A]">
            Welcome back, {managerProfile?.fullName || 'Manager'}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Live overview of customer orders, goldsmith production, and delivery deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('place-order')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#142B4A] hover:bg-[#0D1B2A] text-white text-xs font-semibold shadow-xs transition"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
            Place New Order
          </button>
          <button
            type="button"
            onClick={() => onOpenOrderListWithFilter('All')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F7FB] hover:bg-slate-200/70 text-[#142B4A] text-xs font-semibold border border-slate-200 transition"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            View All Orders
          </button>
          <button
            type="button"
            onClick={() => onNavigate('goldsmiths')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F7FB] hover:bg-slate-200/70 text-[#142B4A] text-xs font-semibold border border-slate-200 transition"
          >
            <Hammer className="w-3.5 h-3.5" />
            Assign Goldsmith
          </button>
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3E5B0]/40 hover:bg-[#F3E5B0]/70 text-[#142B4A] text-xs font-semibold border border-[#D4AF37]/40 transition"
          >
            <Bell className="w-3.5 h-3.5 text-[#B0891E]" />
            Notifications ({unreadNotificationsCount})
          </button>
        </div>
      </div>

      {/* 4 Statistics Cards */}
      <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onOpenOrderListWithFilter('All')}
          className="text-left bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:border-[#D4AF37] hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              Total Orders
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#142B4A]/10 flex items-center justify-center group-hover:bg-[#142B4A] transition">
              <ShoppingBag className="w-4 h-4 text-[#142B4A] group-hover:text-[#D4AF37] transition" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#142B4A]">
            {stats.total}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
            View all orders <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenOrderListWithFilter('Completed')}
          className="text-left bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:border-green-400 hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              Completed Orders
            </span>
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center group-hover:bg-green-600 transition">
              <CheckCircle2 className="w-4 h-4 text-green-600 group-hover:text-white transition" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-green-700">
            {stats.completed}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
            Completed &amp; ready <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenOrderListWithFilter('Pending')}
          className="text-left bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:border-amber-400 hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              Pending Orders
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center group-hover:bg-amber-500 transition">
              <Clock className="w-4 h-4 text-amber-600 group-hover:text-white transition" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-amber-700">
            {stats.pending}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
            In queue &amp; production <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenOrderListWithFilter('Delayed')}
          className="text-left bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:border-red-400 hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              Delayed Orders
            </span>
            <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center group-hover:bg-red-600 transition">
              <AlertTriangle className="w-4 h-4 text-red-600 group-hover:text-white transition" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-red-600">
            {stats.delayed}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
            Past due date <ArrowRight className="w-3 h-3" />
          </div>
        </button>
      </div>

      {/* Main Content Grid: Recent Orders + Deadlines & Delay Alerts */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-hidden">
        {/* A. RECENT ORDERS (2 columns wide on lg) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#142B4A]">
              Recent Orders
            </h2>
            <button
              type="button"
              onClick={() => onOpenOrderListWithFilter('All')}
              className="text-xs font-semibold text-[#142B4A] hover:text-[#D4AF37] transition"
            >
              View All →
            </button>
          </div>

          <div className="flex-1 overflow-auto custom-scrollbar">
            {recentOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                <ShoppingBag className="w-10 h-10 text-slate-300 mb-2" />
                <p className="text-sm font-medium text-slate-600">No orders recorded yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Create your first customer order to start tracking production.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F5F7FB] sticky top-0 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Order ID</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Metal</th>
                    <th className="py-2.5 px-3">Order Date</th>
                    <th className="py-2.5 px-3">Due Date</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3">Goldsmith</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recentOrders.map((order) => {
                    const overdue = isOrderDelayed(order) ? getOverdueDays(order.dueDate) : 0;
                    return (
                      <tr
                        key={order.id}
                        onClick={() => onSelectOrder(order)}
                        className="hover:bg-[#F5F7FB]/80 cursor-pointer transition"
                      >
                        <td className="py-3 px-4 font-semibold text-[#142B4A] whitespace-nowrap">
                          {order.orderId}
                        </td>
                        <td className="py-3 px-3 font-medium text-[#253449]">
                          {order.customerName}
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {order.metalType} ({order.metalQuality})
                        </td>
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {formatDate(order.orderDate)}
                        </td>
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {formatDate(order.dueDate)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-[#142B4A] whitespace-nowrap">
                          {formatINR(order.finalAmount)}
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {order.assignedGoldsmithName || (
                            <span className="text-slate-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={order.orderStatus} overdueDays={overdue} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right Column: Delay Alerts + Upcoming Deadlines */}
        <div className="flex flex-col gap-4 min-h-0 overflow-hidden">
          {/* C. DELAY ALERTS */}
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-red-200/80 shadow-xs flex flex-col overflow-hidden">
            <div className="shrink-0 px-4 py-3 border-b border-red-100 bg-red-50/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <h2 className="font-display text-sm font-semibold text-red-800">
                  Delay Alerts ({delayedOrders.length})
                </h2>
              </div>
              {delayedOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenOrderListWithFilter('Delayed')}
                  className="text-[11px] font-semibold text-red-700 hover:underline"
                >
                  View All
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
              {delayedOrders.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400 py-4">
                  No delayed orders. All schedules on track.
                </div>
              ) : (
                delayedOrders.map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => onSelectOrder(order)}
                    className="w-full text-left p-2.5 rounded-xl bg-red-50/50 hover:bg-red-50 border border-red-100 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-red-800">{order.orderId}</span>
                      <span className="text-[11px] font-semibold text-red-600">
                        {getOverdueDays(order.dueDate)}d overdue
                      </span>
                    </div>
                    <div className="text-xs text-[#253449] font-medium truncate mt-0.5">
                      {order.orderName} — {order.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Goldsmith: {order.assignedGoldsmithName || 'Unassigned'}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* B. UPCOMING DEADLINES */}
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col overflow-hidden">
            <div className="shrink-0 px-4 py-3 border-b border-slate-100 bg-[#F5F7FB]/70 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#142B4A]" />
              <h2 className="font-display text-sm font-semibold text-[#142B4A]">
                Upcoming Deadlines ({upcomingDeadlines.length})
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
              {upcomingDeadlines.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400 py-4">
                  No upcoming deadlines in the next 5 days.
                </div>
              ) : (
                upcomingDeadlines.map((order) => {
                  const days = getDaysUntilDue(order.dueDate);
                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => onSelectOrder(order)}
                      className="w-full text-left p-2.5 rounded-xl bg-[#F5F7FB] hover:bg-amber-50/60 border border-slate-200/70 transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#142B4A]">{order.orderId}</span>
                        <span className="text-[11px] font-semibold text-amber-700">
                          {days === 0 ? 'Due Today' : `In ${days}d`}
                        </span>
                      </div>
                      <div className="text-xs text-[#253449] font-medium truncate mt-0.5">
                        {order.orderName} — {order.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Due: {formatDate(order.dueDate)}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
