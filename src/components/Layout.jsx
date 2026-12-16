import React from 'react';
import {
  Gem,
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Hammer,
  Bell,
  Settings,
  LogOut,
  User,
  Lock,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'place-order', label: 'Place Order', icon: PlusCircle },
  { id: 'order-list', label: 'Order List', icon: ClipboardList },
  { id: 'goldsmiths', label: 'Goldsmiths', icon: Hammer },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({
  activePage,
  onNavigate,
  managerProfile,
  unreadCount,
  onLockSession,
  onLogout,
  children,
}) {
  return (
    <div className="h-screen w-full flex flex-col bg-[#F5F7FB] overflow-hidden">
      {/* TOP HEADER */}
      <header className="shrink-0 bg-[#142B4A] text-white border-b border-[#D4AF37]/30 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Logo / Brand */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-3 text-left group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0D1B2A] border border-[#D4AF37]/60 flex items-center justify-center shadow-inner group-hover:border-[#D4AF37] transition">
              <Gem className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <div className="font-brand text-sm sm:text-base font-bold tracking-wider text-white leading-tight">
                JEWELLERY MANAGEMENT
              </div>
              <div className="text-[11px] text-[#F3E5B0] tracking-wide">
                Jewellery Management System
              </div>
            </div>
          </button>

          {/* Right: Notification Bell, Profile, Settings, Logout */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              title="Notifications"
              className="relative p-2 rounded-xl bg-[#0D1B2A]/60 hover:bg-[#0D1B2A] border border-white/10 transition"
            >
              <Bell className="w-4 h-4 text-[#F3E5B0]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              title="Profile & Settings"
              className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#0D1B2A]/60 hover:bg-[#0D1B2A] border border-white/10 transition"
            >
              <div className="w-7 h-7 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/50 flex items-center justify-center">
                <User className="w-3.5 h-3.5 text-[#D4AF37]" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-white leading-tight max-w-[140px] truncate">
                  {managerProfile?.fullName || 'Manager'}
                </div>
                <div className="text-[10px] text-[#F3E5B0]/80">Store Manager</div>
              </div>
            </button>

            {managerProfile?.pinEnabled && (
              <button
                type="button"
                onClick={onLockSession}
                title="Quick Lock with PIN"
                className="p-2 rounded-xl bg-[#0D1B2A]/60 hover:bg-[#0D1B2A] border border-white/10 text-[#F3E5B0] transition"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D1B2A]/60 hover:bg-red-600/80 border border-white/10 text-xs font-medium text-white transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* HORIZONTAL NAVIGATION BAR */}
        <nav className="bg-[#0D1B2A] border-t border-white/10">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto custom-scrollbar">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-medium whitespace-nowrap transition border-b-2 ${
                    isActive
                      ? 'text-[#D4AF37] border-[#D4AF37] bg-white/5'
                      : 'text-slate-300 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#D4AF37]' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 min-h-0 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-3 overflow-hidden flex flex-col">
        {children}
      </main>
    </div>
  );
}
