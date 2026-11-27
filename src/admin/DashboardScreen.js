import { useEffect, useState } from 'react';
import { getDashboardAnalytics } from '../api/analytics';

export function DashboardScreen({ storeId, onNavigateTab }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    getDashboardAnalytics(storeId)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.response?.data?.message ?? e.message ?? 'Failed to load dashboard metrics');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [storeId]);

  if (loading) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', color: '#6b7280' }}>
        Loading store analytics & KPIs…
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#b91c1c', margin: '20px auto', maxWidth: 960 }}>
        {error}
      </div>
    );
  }

  const { metrics, utmPerformance, recentSales, recentOrders } = data || {};

  return (
    <div style={{ maxWidth: 1040, margin: '20px auto', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. Header & KPI Grid */}
      <div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 6px', color: '#111827' }}>Store Executive Dashboard</h2>
        <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>
          Real-time retail sales, online orders, inventory health, and marketing campaign attribution.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        {/* Total Revenue */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 18, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Total Net Revenue</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#059669', margin: '6px 0 2px' }}>
            ${metrics?.totalRevenue ?? '0.00'}
          </div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            POS: ${metrics?.posSalesRevenue} · Web: ${metrics?.ordersRevenue}
          </div>
        </div>

        {/* Transactions & AOV */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 18, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Transactions & AOV</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#111827', margin: '6px 0 2px' }}>
            {(metrics?.totalOrdersCount ?? 0) + (metrics?.totalSalesCount ?? 0)}
          </div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            Average Order Value: <strong>${metrics?.averageOrderValue ?? '0.00'}</strong>
          </div>
        </div>

        {/* Inventory On-Hand Value */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 18, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>FIFO Inventory Valuation</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#2563eb', margin: '6px 0 2px' }}>
            ${metrics?.inventoryCostValue ?? '0.00'}
          </div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            {metrics?.totalStockUnits ?? 0} active units on hand across batches
          </div>
        </div>

        {/* Low Stock Alerts Badge */}
        <div
          onClick={() => onNavigateTab && onNavigateTab('low-stock')}
          style={{
            background: (metrics?.lowStockAlerts ?? 0) > 0 ? '#fffbeb' : '#fff',
            border: `1px solid ${(metrics?.lowStockAlerts ?? 0) > 0 ? '#fde68a' : '#e5e7eb'}`,
            borderRadius: 10,
            padding: 18,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            cursor: onNavigateTab ? 'pointer' : 'default',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#92400e', textTransform: 'uppercase' }}>Inventory Alerts</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: (metrics?.lowStockAlerts ?? 0) > 0 ? '#d97706' : '#111827', margin: '6px 0 2px' }}>
            {metrics?.lowStockAlerts ?? 0} items
          </div>
          <div style={{ fontSize: 12, color: '#b45309' }}>
            {metrics?.outOfStockCount ? `${metrics.outOfStockCount} out of stock · ` : ''}Click to review alerts →
          </div>
        </div>
      </div>

      {/* 2. Marketing & UTM Campaign Attribution Section */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: '20px 24px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#111827' }}>
              Marketing Campaign Attribution (UTM Tracking)
            </h3>
            <span style={{ fontSize: 12, color: '#6b7280' }}>
              Revenue and orders tracked via <code>utm_campaign</code>, <code>utm_source</code>, and <code>utm_medium</code>.
            </span>
          </div>
        </div>

        {Array.isArray(utmPerformance) && utmPerformance.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f3f4f6', color: '#6b7280' }}>
                  <th style={{ padding: '8px 10px' }}>Campaign</th>
                  <th style={{ padding: '8px 10px' }}>Source</th>
                  <th style={{ padding: '8px 10px' }}>Medium</th>
                  <th align="right" style={{ padding: '8px 10px' }}>Orders</th>
                  <th align="right" style={{ padding: '8px 10px' }}>Attributed Revenue</th>
                </tr>
              </thead>
              <tbody>
                {utmPerformance.map((c, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #f9fafb' }}>
                    <td style={{ padding: '10px', fontWeight: 600, color: '#1f2937' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 6, background: '#eef2ff', color: '#4338ca', fontSize: 12 }}>
                        {c.campaign}
                      </span>
                    </td>
                    <td style={{ padding: '10px', color: '#4b5563' }}>{c.source}</td>
                    <td style={{ padding: '10px', color: '#6b7280' }}>{c.medium}</td>
                    <td align="right" style={{ padding: '10px', fontWeight: 600 }}>{c.ordersCount}</td>
                    <td align="right" style={{ padding: '10px', fontWeight: 700, color: '#059669' }}>
                      ${c.revenue}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>No campaign-attributed orders recorded yet.</p>
        )}
      </div>

      {/* 3. Recent Transactions Feed */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* Recent Web Orders */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 18 }}>
          <h4 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: '#111827' }}>Recent Web Orders</h4>
          {Array.isArray(recentOrders) && recentOrders.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 12 }}>
              {recentOrders.map((o) => (
                <li key={o.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <span style={{ fontWeight: 600, color: '#111827' }}>{o.customerName}</span>
                    <span style={{ color: '#6b7280', marginLeft: 6 }}>({o.itemsCount} items)</span>
                    {o.utmCampaign ? (
                      <span style={{ display: 'block', fontSize: 11, color: '#4f46e5' }}>🏷️ {o.utmCampaign}</span>
                    ) : null}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: '#111827' }}>${o.total}</div>
                    <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: '#f3f4f6', color: '#4b5563' }}>
                      {o.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>No web orders recorded.</p>
          )}
        </div>

        {/* Recent POS Sales */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 18 }}>
          <h4 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: '#111827' }}>Recent In-Store Sales (POS)</h4>
          {Array.isArray(recentSales) && recentSales.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 12 }}>
              {recentSales.map((s) => (
                <li key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <span style={{ fontWeight: 600, color: '#111827' }}>{s.customerName}</span>
                    <span style={{ color: '#6b7280', marginLeft: 6 }}>({s.paymentMethod || 'POS'})</span>
                    {s.utmCampaign ? (
                      <span style={{ display: 'block', fontSize: 11, color: '#4f46e5' }}>🏷️ {s.utmCampaign}</span>
                    ) : null}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: '#059669' }}>${s.total}</div>
                    <span style={{ fontSize: 10, color: '#6b7280' }}>Paid</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>No POS sales recorded.</p>
          )}
        </div>
      </div>
    </div>
  );
}
