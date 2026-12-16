import React, { useEffect, useMemo, useState } from 'react';
import { Gem } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { OrderDetailsModal } from './components/OrderDetailsModal';
import { LoginPage } from './pages/LoginPage';
import { SetupManagerPage } from './pages/SetupManagerPage';
import { PinUnlockPage } from './pages/PinUnlockPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlaceOrderPage } from './pages/PlaceOrderPage';
import { OrderListPage } from './pages/OrderListPage';
import { GoldsmithsPage } from './pages/GoldsmithsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { GoldsmithWorkbenchPage } from './pages/GoldsmithWorkbenchPage';
import {
  subscribeOrders,
  subscribeGoldsmiths,
  subscribeNotifications,
  subscribeMetalRates,
  subscribeActivityLogs,
  subscribeDesignGallery,
  subscribeGoldsmithOrders,
  runDelayAndDeadlineChecks,
} from './services/firestoreService';

function ManagerWorkspace() {
  const {
    managerProfile,
    refreshProfile,
    changePassword,
    resetPassword,
    lockSession,
    logout,
  } = useAuth();

  const [activePage, setActivePage] = useState('dashboard');
  const [orderListFilter, setOrderListFilter] = useState('All');
  const [selectedOrderDocId, setSelectedOrderDocId] = useState(null);

  const [orders, setOrders] = useState([]);
  const [goldsmiths, setGoldsmiths] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [metalRates, setMetalRates] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [customDesigns, setCustomDesigns] = useState([]);

  useEffect(() => {
    const unsubs = [
      subscribeOrders(setOrders),
      subscribeGoldsmiths(setGoldsmiths),
      subscribeNotifications(setNotifications),
      subscribeMetalRates(setMetalRates),
      subscribeActivityLogs(setActivityLogs),
      subscribeDesignGallery(setCustomDesigns),
    ];
    return () => unsubs.forEach((u) => u && u());
  }, []);

  // Automatic delay & approaching deadline detection
  useEffect(() => {
    if (managerProfile?.orderSettings?.enableDelayAlerts !== false && orders.length > 0) {
      runDelayAndDeadlineChecks(orders, managerProfile);
    }
  }, [orders, managerProfile]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isArchived && !n.isRead).length,
    [notifications]
  );

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderDocId) || null,
    [orders, selectedOrderDocId]
  );

  const handleOpenOrderListWithFilter = (filter) => {
    setOrderListFilter(filter);
    setActivePage('order-list');
  };

  return (
    <>
      <Layout
        activePage={activePage}
        onNavigate={(page) => {
          if (page === 'order-list') setOrderListFilter('All');
          setActivePage(page);
        }}
        managerProfile={managerProfile}
        unreadCount={unreadNotificationsCount}
        onLockSession={lockSession}
        onLogout={logout}
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            managerProfile={managerProfile}
            orders={orders}
            unreadNotificationsCount={unreadNotificationsCount}
            onNavigate={setActivePage}
            onOpenOrderListWithFilter={handleOpenOrderListWithFilter}
            onSelectOrder={(o) => setSelectedOrderDocId(o.id)}
          />
        )}

        {activePage === 'place-order' && (
          <PlaceOrderPage
            managerProfile={managerProfile}
            metalRates={metalRates}
            customDesigns={customDesigns}
            onOrderCreated={() => handleOpenOrderListWithFilter('All')}
            onCancel={() => setActivePage('dashboard')}
          />
        )}

        {activePage === 'order-list' && (
          <OrderListPage
            orders={orders}
            goldsmiths={goldsmiths}
            initialStatusFilter={orderListFilter}
            onSelectOrder={(o) => setSelectedOrderDocId(o.id)}
            onNavigatePlaceOrder={() => setActivePage('place-order')}
          />
        )}

        {activePage === 'goldsmiths' && (
          <GoldsmithsPage
            goldsmiths={goldsmiths}
            orders={orders}
            managerProfile={managerProfile}
            onSelectOrder={(o) => setSelectedOrderDocId(o.id)}
          />
        )}

        {activePage === 'notifications' && (
          <NotificationsPage
            notifications={notifications}
            orders={orders}
            onSelectOrderByDocId={(docId) => setSelectedOrderDocId(docId)}
          />
        )}

        {activePage === 'settings' && (
          <SettingsPage
            managerProfile={managerProfile}
            metalRates={metalRates}
            goldsmiths={goldsmiths}
            activityLogs={activityLogs}
            onRefreshProfile={refreshProfile}
            onChangePassword={changePassword}
            onResetPassword={resetPassword}
            onLockSession={lockSession}
            onLogout={logout}
            onNavigateGoldsmiths={() => setActivePage('goldsmiths')}
          />
        )}
      </Layout>

      <OrderDetailsModal
        order={selectedOrder}
        goldsmiths={goldsmiths}
        managerProfile={managerProfile}
        onClose={() => setSelectedOrderDocId(null)}
      />
    </>
  );
}

function GoldsmithWorkspaceWrapper({ goldsmithProfile, onLogout }) {
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    const unsub = subscribeGoldsmithOrders(goldsmithProfile.authUid, setOrders);
    return () => unsub();
  }, [goldsmithProfile.authUid]);

  return (
    <GoldsmithWorkbenchPage
      goldsmithProfile={goldsmithProfile}
      orders={orders}
      onLogout={onLogout}
    />
  );
}

function AppGate() {
  const {
    firebaseUser,
    managerProfile,
    goldsmithProfile,
    loading,
    pinLocked,
    logout,
  } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D1B2A] flex flex-col items-center justify-center text-white gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#142B4A] border border-[#D4AF37]/50 flex items-center justify-center animate-pulse">
          <Gem className="w-6 h-6 text-[#D4AF37]" />
        </div>
        <div className="font-brand text-sm tracking-widest text-[#F3E5B0]">
          JEWELLERY MANAGEMENT
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginPage />;
  }

  if (goldsmithProfile) {
    return (
      <GoldsmithWorkspaceWrapper goldsmithProfile={goldsmithProfile} onLogout={logout} />
    );
  }

  if (!managerProfile) {
    return <SetupManagerPage />;
  }

  if (pinLocked) {
    return <PinUnlockPage />;
  }

  return <ManagerWorkspace />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  );
}
