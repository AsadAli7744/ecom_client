import { useEffect, useState } from 'react';
import './App.css';
import { clearSession, fetchMe } from './api/auth';
import { listStores } from './api/stores';
import { LoginScreen } from './auth/LoginScreen';
import { DashboardScreen } from './admin/DashboardScreen';
import { ProductsManagementScreen } from './admin/ProductsManagementScreen';
import { LowStockAlertsScreen } from './admin/LowStockAlertsScreen';
import { SalesListingScreen } from './admin/SalesListingScreen';
import { ProductBatchesPanel } from './admin/ProductBatchesPanel';
import { MarketingScreen } from './admin/MarketingScreen';
import { StoreSettingsScreen } from './admin/StoreSettingsScreen';
import { captureUtmParameters } from './utils/utm';

function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  // Multi-Tenant Store & Navigation State
  const [stores, setStores] = useState([]);
  const [activeStoreId, setActiveStoreId] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedBatchProductId, setSelectedBatchProductId] = useState('');

  // 1. Session check & UTM capture on mount
  useEffect(() => {
    // Capture any incoming marketing UTM campaign params (e.g. ?utm_campaign=11_11_mega_sale)
    captureUtmParameters();

    const token = localStorage.getItem('accessToken');
    if (!token) {
      setChecking(false);
      return;
    }

    let cancelled = false;
    fetchMe()
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch(() => {
        clearSession();
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Fetch accessible stores when logged in and set default store
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    listStores()
      .then((storeList) => {
        if (cancelled) return;
        const list = Array.isArray(storeList) ? storeList : [];
        setStores(list);
        if (list.length > 0 && !activeStoreId) {
          setActiveStoreId(list[0].id);
        }
      })
      .catch(() => {
        // Handled in individual screen state
      });

    return () => {
      cancelled = true;
    };
  }, [user, activeStoreId]);

  function handleLogout() {
    clearSession();
    setUser(null);
    setStores([]);
    setActiveStoreId('');
  }

  if (checking) {
    return (
      <main className="auth-page">
        <p className="auth-subtitle">Checking session…</p>
      </main>
    );
  }

  if (!user) {
    return <LoginScreen onSuccess={setUser} />;
  }

  const name = [user.firstName, user.lastName].filter(Boolean).join(' ');

  return (
    <div className="app-shell" style={{ minHeight: '100vh', background: '#f8fafc', color: '#1e293b' }}>
      {/* SaaS App Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 24px',
          background: '#fff',
          borderBottom: '1px solid #e2e8f0',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>🛍️</span>
            <strong style={{ fontSize: '1.1rem', color: '#0f172a' }}>E-Commerce SaaS Platform</strong>
          </div>

          {/* Active Store Indicator */}
          {stores.length > 0 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                background: '#f1f5f9',
                borderRadius: 8,
                fontSize: 12,
                border: '1px solid #cbd5e1',
              }}
            >
              <span style={{ color: '#64748b' }}>Store:</span>
              <select
                value={activeStoreId}
                onChange={(e) => setActiveStoreId(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontWeight: 700,
                  color: '#0f172a',
                  cursor: 'pointer',
                  outline: 'none',
                  fontSize: 12,
                }}
              >
                {stores.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {idx === 0 ? '(Default)' : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        {/* User Info & Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>{name || user.email}</div>
            <span
              style={{
                fontSize: 11,
                padding: '1px 6px',
                borderRadius: 4,
                background: '#e0e7ff',
                color: '#3730a3',
                textTransform: 'capitalize',
                fontWeight: 600,
              }}
            >
              {user.role}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              background: '#0f172a',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            Log out
          </button>
        </div>
      </header>

      {/* Tab Navigation Bar */}
      <nav
        style={{
          display: 'flex',
          gap: 6,
          padding: '8px 24px',
          background: '#fff',
          borderBottom: '1px solid #e2e8f0',
          overflowX: 'auto',
        }}
      >
        {[
          { id: 'dashboard', label: '📊 Dashboard' },
          { id: 'catalog', label: '🛍️ Products & Catalog' },
          { id: 'batches', label: '📦 FIFO Batches & Valuation' },
          { id: 'low-stock', label: '⚠️ Low Stock Alerts' },
          { id: 'sales', label: '🧾 Sales, Orders & Invoices' },
          { id: 'marketing', label: '🏷️ Marketing & Campaigns' },
          { id: 'settings', label: '⚙️ Store & Staff' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: isActive ? 700 : 500,
                border: 'none',
                background: isActive ? '#0f172a' : 'transparent',
                color: isActive ? '#fff' : '#475569',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Main View Area */}
      <main style={{ padding: '0 24px 40px' }}>
        {activeStoreId ? (
          <>
            {activeTab === 'dashboard' && (
              <DashboardScreen
                storeId={activeStoreId}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}
            {activeTab === 'catalog' && (
              <ProductsManagementScreen
                storeId={activeStoreId}
                onInspectBatches={(pid) => {
                  setSelectedBatchProductId(pid);
                  setActiveTab('batches');
                }}
              />
            )}
            {activeTab === 'batches' && (
              <ProductBatchesPanel
                storeId={activeStoreId}
                initialProductId={selectedBatchProductId}
              />
            )}
            {activeTab === 'low-stock' && (
              <LowStockAlertsScreen
                storeId={activeStoreId}
                onSelectProductForBatches={(pid) => {
                  setSelectedBatchProductId(pid);
                  setActiveTab('batches');
                }}
              />
            )}
            {activeTab === 'sales' && <SalesListingScreen storeId={activeStoreId} />}
            {activeTab === 'marketing' && <MarketingScreen storeId={activeStoreId} />}
            {activeTab === 'settings' && (
              <StoreSettingsScreen storeId={activeStoreId} currentUser={user} />
            )}
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
            <p>Loading your assigned store context…</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
