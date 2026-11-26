import { useCallback, useState } from 'react';
import { getInventoryValuation, listProductBatches } from '../api/inventory';

/**
 * Lightweight admin probe for FIFO batches (ties to server inventory endpoints).
 * Replace with full admin layout when the dashboard shell is built.
 */
export function ProductBatchesPanel() {
  const [storeId, setStoreId] = useState('');
  const [productId, setProductId] = useState('');
  const [batches, setBatches] = useState(null);
  const [valuation, setValuation] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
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

  return (
    <section data-testid="inventory-admin" style={{ marginTop: 24, textAlign: 'left', maxWidth: 720, marginInline: 'auto' }}>
      <h2 style={{ fontSize: '1.1rem' }}>Inventory batches (admin)</h2>
      <p style={{ fontSize: 13, opacity: 0.85 }}>
        Uses JWT from localStorage. Log in via API first, then load batches for a product.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <input
          placeholder="storeId (uuid)"
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
          style={{ flex: 1, minWidth: 220 }}
        />
        <input
          placeholder="productId (uuid)"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          style={{ flex: 1, minWidth: 220 }}
        />
        <button type="button" onClick={load} disabled={loading || !storeId || !productId}>
          {loading ? 'Loading…' : 'Load batches'}
        </button>
      </div>
      {error ? <p style={{ color: '#c00', fontSize: 13 }}>{error}</p> : null}
      {valuation ? (
        <div style={{ fontSize: 13, marginBottom: 12 }}>
          <strong>Valuation</strong>: on-hand (batches) {valuation.stockQuantityFromBatches} units · at full
          purchase cost {valuation.inventoryAtFullPurchaseCost} · product.stockQuantity field{' '}
          {valuation.productStockQuantityField}
        </div>
      ) : null}
      {Array.isArray(batches) && batches.length > 0 ? (
        <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th align="left">Batch</th>
              <th align="left">Status</th>
              <th align="right">Remaining</th>
              <th align="right">Unit full cost</th>
              <th align="left">Purchase date</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => (
              <tr key={b.id}>
                <td>{b.batchCode}</td>
                <td>{b.status}</td>
                <td align="right">{b.quantityRemaining}</td>
                <td align="right">{b.unitFullPurchasePrice}</td>
                <td>{b.purchaseDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
