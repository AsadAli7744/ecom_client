import { useCallback, useEffect, useState } from 'react';
import { getInventoryValuation, listProductBatches, listStoreProducts } from '../api/inventory';
import { listStores } from '../api/stores';

/**
 * Admin panel for FIFO inventory batches.
 * Automatically loads user's accessible stores and products with dropdown selection.
 */
export function ProductBatchesPanel({ initialProductId, storeId: propStoreId }) {
  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [storeId, setStoreId] = useState(propStoreId || '');
  const [productId, setProductId] = useState(initialProductId || '');
  const [customMode, setCustomMode] = useState(false);

  useEffect(() => {
    if (propStoreId && propStoreId !== storeId) {
      setStoreId(propStoreId);
    }
  }, [propStoreId, storeId]);

  useEffect(() => {
    if (initialProductId) {
      setProductId(initialProductId);
    }
  }, [initialProductId]);

  const [batches, setBatches] = useState(null);
  const [valuation, setValuation] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStores, setLoadingStores] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // 1. Fetch accessible stores on mount and auto-select default store
  useEffect(() => {
    let cancelled = false;
    setLoadingStores(true);
    listStores()
      .then((data) => {
        if (cancelled) return;
        const storeList = Array.isArray(data) ? data : [];
        setStores(storeList);
        if (storeList.length > 0) {
          setStoreId(storeList[0].id);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.response?.data?.message ?? e.message ?? 'Failed to load stores');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStores(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Fetch products whenever selected store changes
  useEffect(() => {
    if (!storeId) {
      setProducts([]);
      setProductId('');
      return;
    }

    let cancelled = false;
    setLoadingProducts(true);
    listStoreProducts(storeId)
      .then((data) => {
        if (cancelled) return;
        const productList = Array.isArray(data) ? data : [];
        setProducts(productList);
        if (productList.length > 0) {
          if (initialProductId && productList.some((p) => p.id === initialProductId)) {
            setProductId(initialProductId);
          } else {
            setProductId(productList[0].id);
          }
        } else {
          setProductId('');
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.response?.data?.message ?? e.message ?? 'Failed to load products');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingProducts(false);
      });

    return () => {
      cancelled = true;
    };
  }, [storeId, initialProductId]);

  // 3. Load batches & valuation
  const load = useCallback(async () => {
    if (!storeId || !productId) return;
    setError('');
    setLoading(true);
    try {
      const [b, v] = await Promise.all([
        listProductBatches(storeId, productId, 'all'),
        getInventoryValuation(storeId, productId),
      ]);
      setBatches(b);
      setValuation(v);
    } catch (e) {
      setError(e?.response?.data?.message ?? e.message ?? 'Request failed');
      setBatches(null);
      setValuation(null);
    } finally {
      setLoading(false);
    }
  }, [storeId, productId]);

  // Automatically load batches when store and product are ready
  useEffect(() => {
    if (storeId && productId && !customMode) {
      load();
    }
  }, [storeId, productId, customMode, load]);

  return (
    <section
      data-testid="inventory-admin"
      style={{
        marginTop: 24,
        textAlign: 'left',
        maxWidth: 820,
        marginInline: 'auto',
        padding: '24px',
        background: '#fff',
        borderRadius: 12,
        border: '1px solid #e5e7eb',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <h2 style={{ fontSize: '1.25rem', margin: 0, color: '#111827' }}>Inventory Batches (FIFO)</h2>
        <button
          type="button"
          onClick={() => setCustomMode(!customMode)}
          style={{
            background: 'none',
            border: 'none',
            color: '#4f46e5',
            cursor: 'pointer',
            fontSize: '0.85rem',
            textDecoration: 'underline',
          }}
        >
          {customMode ? '← Use Dropdown Selectors' : 'Enter Custom UUIDs'}
        </button>
      </div>

      <p style={{ fontSize: 13, color: '#6b7280', margin: '0 0 18px' }}>
        {customMode
          ? 'Enter storeId and productId manually.'
          : 'Automatically loaded your default store and products.'}
      </p>

      {/* Selector Controls */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: customMode ? '1fr 1fr auto' : '1fr 1.5fr auto',
          gap: 12,
          alignItems: 'end',
          marginBottom: 16,
        }}
      >
        {/* Store Control */}
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#374151', marginBottom: 4 }}>
            Store
          </label>
          {customMode ? (
            <input
              placeholder="storeId (uuid)"
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db' }}
            />
          ) : (
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              disabled={loadingStores || stores.length === 0}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', background: '#fff' }}
            >
              {loadingStores ? (
                <option>Loading stores…</option>
              ) : stores.length === 0 ? (
                <option value="">No stores found</option>
              ) : (
                stores.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {idx === 0 ? '(Default)' : ''}
                  </option>
                ))
              )}
            </select>
          )}
        </div>

        {/* Product Control */}
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#374151', marginBottom: 4 }}>
            Product
          </label>
          {customMode ? (
            <input
              placeholder="productId (uuid)"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db' }}
            />
          ) : (
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              disabled={loadingProducts || products.length === 0}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', background: '#fff' }}
            >
              {loadingProducts ? (
                <option>Loading products…</option>
              ) : products.length === 0 ? (
                <option value="">No products in this store</option>
              ) : (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (SKU: {p.sku})
                  </option>
                ))
              )}
            </select>
          )}
        </div>

        {/* Refresh / Load Button */}
        <div>
          <button
            type="button"
            onClick={load}
            disabled={loading || !storeId || !productId}
            style={{
              padding: '9px 18px',
              borderRadius: 6,
              background: '#111827',
              color: '#fff',
              border: 'none',
              cursor: loading || !storeId || !productId ? 'not-allowed' : 'pointer',
              opacity: loading || !storeId || !productId ? 0.6 : 1,
              fontWeight: 500,
            }}
          >
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error ? (
        <div style={{ padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, color: '#b91c1c', fontSize: 13, marginBottom: 16 }}>
          {error}
        </div>
      ) : null}

      {/* Valuation Summary Card */}
      {valuation ? (
        <div
          style={{
            display: 'flex',
            gap: 24,
            padding: '14px 18px',
            background: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 13,
          }}
        >
          <div>
            <div style={{ color: '#6b7280', fontSize: 11, textTransform: 'uppercase', fontWeight: 600 }}>Active Batches Stock</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#111827' }}>{valuation.stockQuantityFromBatches} units</div>
          </div>
          <div style={{ borderLeft: '1px solid #e5e7eb', paddingLeft: 24 }}>
            <div style={{ color: '#6b7280', fontSize: 11, textTransform: 'uppercase', fontWeight: 600 }}>Total Inventory Value (Cost)</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#059669' }}>${valuation.inventoryAtFullPurchaseCost}</div>
          </div>
          <div style={{ borderLeft: '1px solid #e5e7eb', paddingLeft: 24 }}>
            <div style={{ color: '#6b7280', fontSize: 11, textTransform: 'uppercase', fontWeight: 600 }}>Product Record Stock</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#4b5563' }}>{valuation.productStockQuantityField} units</div>
          </div>
        </div>
      ) : null}

      {/* Batches Table */}
      {loading ? (
        <p style={{ fontSize: 13, color: '#6b7280' }}>Fetching inventory batches…</p>
      ) : Array.isArray(batches) && batches.length > 0 ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb', color: '#4b5563' }}>
                <th style={{ padding: '8px 10px' }}>Batch Code</th>
                <th style={{ padding: '8px 10px' }}>Lot #</th>
                <th style={{ padding: '8px 10px' }}>Status</th>
                <th align="right" style={{ padding: '8px 10px' }}>Remaining</th>
                <th align="right" style={{ padding: '8px 10px' }}>Unit Cost</th>
                <th style={{ padding: '8px 10px' }}>Purchase Date</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px', fontWeight: 600 }}>{b.batchCode}</td>
                  <td style={{ padding: '10px', color: '#6b7280' }}>{b.lotNumber || '—'}</td>
                  <td style={{ padding: '10px' }}>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 9999,
                        fontSize: 11,
                        fontWeight: 600,
                        background: b.status === 'active' ? '#ecfdf5' : '#f3f4f6',
                        color: b.status === 'active' ? '#047857' : '#6b7280',
                      }}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td align="right" style={{ padding: '10px', fontWeight: 600 }}>
                    {b.quantityRemaining} / {b.quantityPurchased}
                  </td>
                  <td align="right" style={{ padding: '10px' }}>
                    ${b.unitFullPurchasePrice}
                  </td>
                  <td style={{ padding: '10px', color: '#6b7280' }}>{b.purchaseDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !loading && productId ? (
        <p style={{ fontSize: 13, color: '#6b7280', margin: '12px 0 0' }}>No batches found for this product.</p>
      ) : null}
    </section>
  );
}
