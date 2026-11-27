import { useEffect, useState } from 'react';
import { getLowStockAlerts } from '../api/inventory';

export function LowStockAlertsScreen({ storeId, onSelectProductForBatches }) {
  const [data, setData] = useState(null);
  const [threshold, setThreshold] = useState(10);
  const [filterUrgency, setFilterUrgency] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    getLowStockAlerts(storeId, threshold)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.response?.data?.message ?? e.message ?? 'Failed to load stock alerts');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [storeId, threshold]);

  const alerts = data?.alerts || [];
  const filteredAlerts =
    filterUrgency === 'ALL' ? alerts : alerts.filter((a) => a.urgency === filterUrgency);

  const getUrgencyBadge = (urgency) => {
    switch (urgency) {
      case 'OUT_OF_STOCK':
        return { label: 'Out of Stock', bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' };
      case 'CRITICAL':
        return { label: 'Critical Low', bg: '#fff7ed', color: '#c2410c', border: '#ffedd5' };
      case 'LOW':
      default:
        return { label: 'Low Stock', bg: '#fffbeb', color: '#b45309', border: '#fde68a' };
    }
  };

  return (
    <div style={{ maxWidth: 1040, margin: '20px auto', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 4px', color: '#111827' }}>
            Low Stock & Inventory Alerts
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>
            Merchant warnings for products nearing depletion or out of stock based on safety thresholds.
          </p>
        </div>

        {/* Threshold Adjustment */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <label style={{ fontWeight: 600, color: '#374151' }}>Alert Threshold:</label>
          <select
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #d1d5db', background: '#fff' }}
          >
            <option value={5}>≤ 5 units</option>
            <option value={10}>≤ 10 units (Recommended)</option>
            <option value={20}>≤ 20 units</option>
            <option value={50}>≤ 50 units</option>
          </select>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div
          onClick={() => setFilterUrgency('ALL')}
          style={{
            background: filterUrgency === 'ALL' ? '#f3f4f6' : '#fff',
            border: `2px solid ${filterUrgency === 'ALL' ? '#111827' : '#e5e7eb'}`,
            borderRadius: 8,
            padding: 14,
            cursor: 'pointer',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Total Alerts</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#111827' }}>{data?.totalAlerts ?? 0}</div>
        </div>

        <div
          onClick={() => setFilterUrgency('OUT_OF_STOCK')}
          style={{
            background: filterUrgency === 'OUT_OF_STOCK' ? '#fee2e2' : '#fff',
            border: `2px solid ${filterUrgency === 'OUT_OF_STOCK' ? '#dc2626' : '#fecaca'}`,
            borderRadius: 8,
            padding: 14,
            cursor: 'pointer',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' }}>Out of Stock</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#b91c1c' }}>{data?.outOfStockCount ?? 0}</div>
        </div>

        <div
          onClick={() => setFilterUrgency('CRITICAL')}
          style={{
            background: filterUrgency === 'CRITICAL' ? '#ffedd5' : '#fff',
            border: `2px solid ${filterUrgency === 'CRITICAL' ? '#ea580c' : '#fed7aa'}`,
            borderRadius: 8,
            padding: 14,
            cursor: 'pointer',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: '#c2410c', textTransform: 'uppercase' }}>Critical Low</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#c2410c' }}>{data?.criticalCount ?? 0}</div>
        </div>

        <div
          onClick={() => setFilterUrgency('LOW')}
          style={{
            background: filterUrgency === 'LOW' ? '#fef3c7' : '#fff',
            border: `2px solid ${filterUrgency === 'LOW' ? '#d97706' : '#fde68a'}`,
            borderRadius: 8,
            padding: 14,
            cursor: 'pointer',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>Low Stock</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#b45309' }}>{data?.lowCount ?? 0}</div>
        </div>
      </div>

      {error ? (
        <div style={{ padding: '12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, color: '#b91c1c', fontSize: 13 }}>
          {error}
        </div>
      ) : null}

      {/* Alerts Table */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#6b7280', margin: 20, fontSize: 13 }}>Evaluating inventory stock levels…</p>
        ) : filteredAlerts.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb', color: '#4b5563' }}>
                  <th style={{ padding: '10px 12px' }}>Product</th>
                  <th style={{ padding: '10px 12px' }}>SKU</th>
                  <th style={{ padding: '10px 12px' }}>Category</th>
                  <th align="right" style={{ padding: '10px 12px' }}>On-Hand Stock</th>
                  <th align="right" style={{ padding: '10px 12px' }}>Min Safety Level</th>
                  <th style={{ padding: '10px 12px' }}>Urgency</th>
                  <th style={{ padding: '10px 12px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAlerts.map((a) => {
                  const badge = getUrgencyBadge(a.urgency);
                  return (
                    <tr key={a.productId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px', fontWeight: 600, color: '#111827' }}>
                        {a.name}
                        {a.stockQuantity === 0 ? (
                          <span style={{ marginLeft: 8, fontSize: 11, color: '#dc2626' }}>● Needs Immediate Restock</span>
                        ) : null}
                      </td>
                      <td style={{ padding: '12px', color: '#6b7280', fontFamily: 'monospace' }}>{a.sku}</td>
                      <td style={{ padding: '12px', color: '#4b5563' }}>{a.categoryName}</td>
                      <td align="right" style={{ padding: '12px', fontWeight: 700, color: a.stockQuantity === 0 ? '#dc2626' : '#111827' }}>
                        {a.stockQuantity} units
                      </td>
                      <td align="right" style={{ padding: '12px', color: '#6b7280' }}>
                        {a.minStockLevel || 5} units
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 9999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        {onSelectProductForBatches ? (
                          <button
                            type="button"
                            onClick={() => onSelectProductForBatches(a.productId)}
                            style={{
                              padding: '5px 10px',
                              background: '#f3f4f6',
                              border: '1px solid #d1d5db',
                              borderRadius: 6,
                              fontSize: 12,
                              cursor: 'pointer',
                              fontWeight: 500,
                            }}
                          >
                            Inspect Batches →
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '30px', color: '#059669' }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>✅</div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>All product inventory levels are healthy!</div>
            <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>
              No products are currently under the alert threshold of {threshold} units.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
