import React, { useEffect, useState, useCallback } from 'react';
import { listSales } from '../api/sales';
import { listOrders, updateOrderStatus } from '../api/orders';

export function SalesListingScreen({ storeId }) {
  const [sales, setSales] = useState([]);
  const [orders, setOrders] = useState([]);
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Invoice Modal State
  const [activeInvoiceTransaction, setActiveInvoiceTransaction] = useState(null);

  // Status updating state
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const loadData = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    setError('');
    try {
      const [salesData, ordersData] = await Promise.all([
        listSales(storeId),
        listOrders(storeId),
      ]);
      setSales(Array.isArray(salesData) ? salesData : []);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
    } catch (e) {
      setError(e?.response?.data?.message ?? e.message ?? 'Failed to load sales and orders');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const triggerSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleUpdateStatus = async (orderId, nextStatus) => {
    setUpdatingOrderId(orderId);
    setError('');
    try {
      await updateOrderStatus(storeId, orderId, { status: nextStatus });
      triggerSuccess(`Order ${orderId.slice(0, 8)} status updated to "${nextStatus.toUpperCase()}".`);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to update order status');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleUpdatePaymentStatus = async (orderId, nextPaymentStatus) => {
    setUpdatingOrderId(orderId);
    setError('');
    try {
      await updateOrderStatus(storeId, orderId, { paymentStatus: nextPaymentStatus });
      triggerSuccess(`Order ${orderId.slice(0, 8)} payment updated to "${nextPaymentStatus.toUpperCase()}".`);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to update payment status');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Combine and format transactions
  const combinedTransactions = [
    ...sales.map((s) => ({
      raw: s,
      id: s.id,
      date: new Date(s.saleDate || s.createdAt),
      channel: 'POS',
      customerName: s.customer?.fullName ?? 'Counter Walk-in Customer',
      customerEmail: s.customer?.email ?? 'N/A',
      customerPhone: s.customer?.phone ?? 'N/A',
      paymentMethod: s.paymentMethod || 'Retail Cash / Card POS',
      paymentStatus: s.paymentStatus || 'PAID',
      status: 'COMPLETED',
      itemsCount: s.items?.length ?? 1,
      items: s.items || [],
      subtotal: s.subtotal || s.total,
      discount: s.discount || '0.00',
      tax: s.tax || '0.00',
      shipping: '0.00',
      total: s.total,
      utmCampaign: s.utmCampaign,
      utmSource: s.utmSource,
      utmMedium: s.utmMedium,
      notes: s.notes,
    })),
    ...orders.map((o) => ({
      raw: o,
      id: o.id,
      date: new Date(o.createdAt),
      channel: 'ONLINE',
      customerName: o.customer?.fullName ?? 'Online Shopper',
      customerEmail: o.customer?.email ?? 'N/A',
      customerPhone: o.customer?.phone ?? 'N/A',
      paymentMethod: o.paymentMethod || 'Online Gateway',
      paymentStatus: o.paymentStatus || 'PENDING',
      status: o.status || 'PENDING',
      itemsCount: o.items?.length ?? 1,
      items: o.items || [],
      subtotal: o.subtotal || o.total,
      discount: o.discount || '0.00',
      tax: o.tax || '0.00',
      shipping: o.shippingAmount || '0.00',
      total: o.total,
      utmCampaign: o.utmCampaign,
      utmSource: o.utmSource,
      utmMedium: o.utmMedium,
      notes: o.discount && parseFloat(o.discount) > 0 ? `Discount: Rs. ${o.discount}` : null,
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  const filteredTransactions = combinedTransactions.filter((t) => {
    if (channelFilter === 'POS') return t.channel === 'POS';
    if (channelFilter === 'ONLINE') return t.channel === 'ONLINE';
    return true;
  });

  const totalRevenue = filteredTransactions.reduce((acc, t) => acc + parseFloat(t.total || 0), 0);

  const printInvoice = () => {
    window.print();
  };

  return (
    <div style={{ maxWidth: 1100, margin: '20px auto', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 4px', color: '#0f172a' }}>
            🧾 Sales, Orders &amp; Invoices
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
            Unified listing of POS register transactions, online storefront orders, status management, and printable receipts (PDF Page 1).
          </p>
        </div>

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: 6 }}>
          {[
            { id: 'ALL', label: `All (${combinedTransactions.length})` },
            { id: 'POS', label: `In-Store POS (${sales.length})` },
            { id: 'ONLINE', label: `Web Orders (${orders.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setChannelFilter(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                fontSize: 13,
                fontWeight: 600,
                border: '1px solid #cbd5e1',
                background: channelFilter === tab.id ? '#0f172a' : '#fff',
                color: channelFilter === tab.id ? '#fff' : '#334155',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {successMsg && (
        <div style={{ padding: '12px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, color: '#065f46', fontSize: 13, fontWeight: 600 }}>
          ✓ {successMsg}
        </div>
      )}

      {error && (
        <div style={{ padding: '12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#991b1b', fontSize: 13 }}>
          ⚠️ {error}
        </div>
      )}

      {/* Transactions Table Card */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontSize: 13, color: '#64748b' }}>
            Showing <strong>{filteredTransactions.length}</strong> transactions
          </span>
          <span style={{ fontSize: 15, fontWeight: 700, color: '#16a34a' }}>
            Total Filtered Revenue: Rs. {totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </span>
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748b', margin: 20, fontSize: 13 }}>Loading sales records…</p>
        ) : filteredTransactions.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                  <th style={{ padding: '10px 12px' }}>Date</th>
                  <th style={{ padding: '10px 12px' }}>Channel</th>
                  <th style={{ padding: '10px 12px' }}>Customer</th>
                  <th style={{ padding: '10px 12px' }}>Payment</th>
                  <th style={{ padding: '10px 12px' }}>Campaign (UTM)</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th align="right" style={{ padding: '10px 12px' }}>Total Amount</th>
                  <th align="center" style={{ padding: '10px 12px' }}>Invoice</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((t) => (
                  <tr key={`${t.channel}-${t.id}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px', color: '#475569', whiteSpace: 'nowrap' }}>
                      {t.date.toLocaleDateString()} {t.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background: t.channel === 'POS' ? '#ecfdf5' : '#eef2ff',
                          color: t.channel === 'POS' ? '#047857' : '#4338ca',
                        }}
                      >
                        {t.channel === 'POS' ? '🏬 Retail POS' : '🌐 Web Order'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 600, color: '#0f172a' }}>
                      {t.customerName}
                      <span style={{ display: 'block', fontSize: 11, color: '#94a3b8', fontWeight: 400 }}>
                        {t.itemsCount} item(s)
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: '#334155' }}>
                      <div style={{ fontWeight: 600 }}>{t.paymentMethod}</div>
                      {t.paymentMethod?.toLowerCase().includes('prepaid') || t.paymentMethod?.toLowerCase().includes('card') ? (
                        <span style={{ fontSize: 10, color: '#2563eb', fontWeight: 700 }}>💳 Prepaid 10% applied</span>
                      ) : t.paymentMethod?.toLowerCase().includes('cod') ? (
                        <span style={{ fontSize: 10, color: '#d97706' }}>Cash on Delivery</span>
                      ) : null}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {t.utmCampaign ? (
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ padding: '2px 8px', borderRadius: 4, background: '#f5f3ff', color: '#6d28d9', fontSize: 11, fontWeight: 600 }}>
                            🏷️ {t.utmCampaign}
                          </span>
                          <span style={{ fontSize: 10, color: '#64748b' }}>
                            {t.utmSource ? `src: ${t.utmSource}` : ''} {t.utmMedium ? `(${t.utmMedium})` : ''}
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: 12 }}>Direct / Organic</span>
                      )}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {t.channel === 'ONLINE' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <select
                            value={t.status.toLowerCase()}
                            disabled={updatingOrderId === t.id}
                            onChange={(e) => handleUpdateStatus(t.id, e.target.value)}
                            style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                              background: '#f8fafc',
                              border: '1px solid #cbd5e1',
                              cursor: 'pointer',
                            }}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          <select
                            value={t.paymentStatus?.toLowerCase() || 'pending'}
                            disabled={updatingOrderId === t.id}
                            onChange={(e) => handleUpdatePaymentStatus(t.id, e.target.value)}
                            style={{
                              padding: '2px 4px',
                              borderRadius: 4,
                              fontSize: 10,
                              fontWeight: 600,
                              background: t.paymentStatus?.toLowerCase() === 'paid' ? '#ecfdf5' : '#fffbeb',
                              color: t.paymentStatus?.toLowerCase() === 'paid' ? '#15803d' : '#b45309',
                              border: '1px solid #cbd5e1',
                              cursor: 'pointer',
                            }}
                          >
                            <option value="pending">Payment: Pending</option>
                            <option value="paid">Payment: Paid</option>
                            <option value="failed">Payment: Failed</option>
                            <option value="refunded">Payment: Refunded</option>
                          </select>
                        </div>
                      ) : (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 9999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: '#ecfdf5',
                            color: '#047857',
                          }}
                        >
                          Completed
                        </span>
                      )}
                    </td>
                    <td align="right" style={{ padding: '12px', fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
                      Rs. {parseFloat(t.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td align="center" style={{ padding: '12px' }}>
                      <button
                        type="button"
                        onClick={() => setActiveInvoiceTransaction(t)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 6,
                          background: '#f1f5f9',
                          color: '#2563eb',
                          border: '1px solid #cbd5e1',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        📄 Invoice
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ textAlign: 'center', color: '#64748b', margin: 20, fontSize: 13 }}>
            No sales or orders found for the selected filter.
          </p>
        )}
      </div>

      {/* Printable Invoice Modal (Page 1) */}
      {activeInvoiceTransaction && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
        >
          <div
            id="printable-invoice-modal"
            style={{
              background: '#fff',
              borderRadius: 12,
              width: '100%',
              maxWidth: 680,
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: 32,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              position: 'relative',
            }}
          >
            {/* Top Toolbar (Hidden during print) */}
            <div
              className="no-print"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 24,
                paddingBottom: 16,
                borderBottom: '1px solid #e2e8f0',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: '#64748b' }}>
                Transaction Invoice Receipt
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={printInvoice}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  🖨️ Print Invoice / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInvoiceTransaction(null)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 6,
                    background: '#f1f5f9',
                    color: '#475569',
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            </div>

            {/* Invoice Printable Body */}
            <div style={{ fontFamily: 'Inter, sans-serif' }}>
              {/* Invoice Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                <div>
                  <h1 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0 0 4px', color: '#0f172a' }}>
                    INVOICE RECEIPT
                  </h1>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Ref #{activeInvoiceTransaction.id.slice(0, 13).toUpperCase()}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    Date: {activeInvoiceTransaction.date.toLocaleString()}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                    🏪 Flagship Store
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>E-Commerce Multi-Tenant SaaS</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Channel: {activeInvoiceTransaction.channel === 'POS' ? 'Retail POS Counter' : 'Online Storefront'}</div>
                </div>
              </div>

              {/* Customer & Payment Summary */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 16,
                  padding: '16px',
                  background: '#f8fafc',
                  borderRadius: 8,
                  marginBottom: 24,
                  fontSize: 12,
                }}
              >
                <div>
                  <strong style={{ color: '#475569', display: 'block', marginBottom: 4 }}>Billed To:</strong>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{activeInvoiceTransaction.customerName}</div>
                  <div style={{ color: '#64748b' }}>Email: {activeInvoiceTransaction.customerEmail}</div>
                  <div style={{ color: '#64748b' }}>Phone: {activeInvoiceTransaction.customerPhone}</div>
                </div>

                <div>
                  <strong style={{ color: '#475569', display: 'block', marginBottom: 4 }}>Payment &amp; Fulfillment:</strong>
                  <div style={{ color: '#0f172a' }}>
                    Method: <strong>{activeInvoiceTransaction.paymentMethod}</strong>
                  </div>
                  <div style={{ color: '#0f172a' }}>
                    Payment Status: <strong style={{ color: '#16a34a' }}>{activeInvoiceTransaction.paymentStatus}</strong>
                  </div>
                  <div style={{ color: '#0f172a' }}>
                    Order Status: <strong>{activeInvoiceTransaction.status}</strong>
                  </div>
                  {activeInvoiceTransaction.utmCampaign && (
                    <div style={{ marginTop: 4, color: '#6d28d9', fontWeight: 600 }}>
                      🏷️ Campaign: {activeInvoiceTransaction.utmCampaign} ({activeInvoiceTransaction.utmSource || 'direct'})
                    </div>
                  )}
                </div>
              </div>

              {/* Itemized Line Items Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 20 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#475569', background: '#f1f5f9' }}>
                    <th style={{ padding: '8px 10px', textAlign: 'left' }}>Item Description</th>
                    <th style={{ padding: '8px 10px', textAlign: 'center', width: 60 }}>Qty</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', width: 100 }}>Unit Price</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', width: 100 }}>Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  {activeInvoiceTransaction.items.length > 0 ? (
                    activeInvoiceTransaction.items.map((item, idx) => {
                      const name = item.product?.name || `Product Line #${idx + 1}`;
                      const sku = item.product?.sku || item.productId?.slice(0, 8);
                      const unitP = parseFloat(item.unitSalePrice || item.price || 0);
                      const qty = item.quantity || 1;
                      const lineTot = parseFloat(item.totalLineAmount || (unitP * qty));

                      return (
                        <tr key={item.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{name}</div>
                            {sku && <div style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>SKU: {sku}</div>}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'center', fontWeight: 600 }}>
                            {qty}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right' }}>
                            Rs. {unitP.toFixed(2)}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700 }}>
                            Rs. {lineTot.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ padding: 12, textAlign: 'center', color: '#64748b' }}>
                        Item details summarized in transaction total.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Total Calculation Breakdown */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
                <div style={{ width: 260, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                    <span>Subtotal:</span>
                    <span>Rs. {parseFloat(activeInvoiceTransaction.subtotal || activeInvoiceTransaction.total).toFixed(2)}</span>
                  </div>

                  {parseFloat(activeInvoiceTransaction.discount || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a', fontWeight: 600 }}>
                      <span>Discount (Offer/Prepaid):</span>
                      <span>- Rs. {parseFloat(activeInvoiceTransaction.discount).toFixed(2)}</span>
                    </div>
                  )}

                  {parseFloat(activeInvoiceTransaction.shipping || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                      <span>Delivery Fee:</span>
                      <span>+ Rs. {parseFloat(activeInvoiceTransaction.shipping).toFixed(2)}</span>
                    </div>
                  )}

                  {parseFloat(activeInvoiceTransaction.tax || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                      <span>Sales Tax:</span>
                      <span>+ Rs. {parseFloat(activeInvoiceTransaction.tax).toFixed(2)}</span>
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      paddingTop: 8,
                      borderTop: '2px solid #0f172a',
                      fontSize: 16,
                      fontWeight: 800,
                      color: '#0f172a',
                    }}
                  >
                    <span>Total Paid:</span>
                    <span>Rs. {parseFloat(activeInvoiceTransaction.total).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Footer Note */}
              <div style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
                Thank you for your business. For order inquiries or returns, please quote Ref #{activeInvoiceTransaction.id.slice(0, 13).toUpperCase()}.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
