import React, { useState, useEffect, useCallback } from 'react';
import {
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  listBanners,
  createBanner,
  updateBanner,
  deleteBanner,
} from '../api/marketing';

export function MarketingScreen({ storeId }) {
  const [activeSubTab, setActiveSubTab] = useState('coupons');
  const [coupons, setCoupons] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Coupon Modal State
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: '10',
    minPurchase: '',
    expiresAt: '',
    isPrepaidOnly: false,
    description: '',
    isActive: true,
  });

  // Banner Modal State
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({
    title: '',
    imageUrl: '',
    linkUrl: '',
    placement: 'hero_banner',
    countdownAlert: 'Sale is live',
    startsAt: '',
    endsAt: '',
    isActive: true,
  });

  // UTM Generator State
  const [utmStoreUrl, setUtmStoreUrl] = useState(window.location.origin);
  const [utmCampaign, setUtmCampaign] = useState('11_11_mega_sale');
  const [utmSource, setUtmSource] = useState('facebook');
  const [utmMedium, setUtmMedium] = useState('cpc');
  const [utmTerm, setUtmTerm] = useState('');
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    setError('');
    try {
      const [cList, bList] = await Promise.all([
        listCoupons(storeId),
        listBanners(storeId),
      ]);
      setCoupons(Array.isArray(cList) ? cList : []);
      setBanners(Array.isArray(bList) ? bList : []);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load marketing tools');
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

  // ================= COUPON ACTIONS =================
  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    try {
      await createCoupon(storeId, {
        code: couponForm.code.trim().toUpperCase(),
        discountType: couponForm.discountType,
        discountValue: couponForm.discountValue,
        minPurchase: couponForm.minPurchase ? couponForm.minPurchase : null,
        expiresAt: couponForm.expiresAt ? couponForm.expiresAt : null,
        isPrepaidOnly: couponForm.isPrepaidOnly,
        description: couponForm.description,
        isActive: couponForm.isActive,
      });
      setIsCouponModalOpen(false);
      triggerSuccess(`Coupon "${couponForm.code.toUpperCase()}" created successfully.`);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create coupon');
    }
  };

  const handleToggleCoupon = async (c) => {
    try {
      const nextActive = !c.isActive;
      await updateCoupon(storeId, c.id, { isActive: nextActive });
      setCoupons((prev) =>
        prev.map((item) => (item.id === c.id ? { ...item, isActive: nextActive } : item))
      );
      triggerSuccess(`Coupon "${c.code}" ${nextActive ? 'activated' : 'disabled'}.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update coupon');
    }
  };

  const handleDeleteCoupon = async (c) => {
    if (!window.confirm(`Delete coupon code "${c.code}"?`)) return;
    try {
      await deleteCoupon(storeId, c.id);
      setCoupons((prev) => prev.filter((item) => item.id !== c.id));
      triggerSuccess(`Coupon "${c.code}" deleted.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete coupon');
    }
  };

  // ================= BANNER ACTIONS =================
  const handleSaveBanner = async (e) => {
    e.preventDefault();
    try {
      await createBanner(storeId, {
        title: bannerForm.title,
        imageUrl: bannerForm.imageUrl,
        linkUrl: bannerForm.linkUrl,
        placement: bannerForm.placement,
        countdownAlert: bannerForm.countdownAlert,
        startsAt: bannerForm.startsAt ? bannerForm.startsAt : null,
        endsAt: bannerForm.endsAt ? bannerForm.endsAt : null,
        isActive: bannerForm.isActive,
      });
      setIsBannerModalOpen(false);
      triggerSuccess(`Campaign Banner "${bannerForm.title}" added.`);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create campaign banner');
    }
  };

  const handleToggleBanner = async (b) => {
    try {
      const nextActive = !b.isActive;
      await updateBanner(storeId, b.id, { isActive: nextActive });
      setBanners((prev) =>
        prev.map((item) => (item.id === b.id ? { ...item, isActive: nextActive } : item))
      );
      triggerSuccess(`Banner "${b.title}" ${nextActive ? 'activated' : 'hidden'}.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update banner');
    }
  };

  const handleDeleteBanner = async (b) => {
    if (!window.confirm(`Delete campaign banner "${b.title}"?`)) return;
    try {
      await deleteBanner(storeId, b.id);
      setBanners((prev) => prev.filter((item) => item.id !== b.id));
      triggerSuccess(`Banner "${b.title}" deleted.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete banner');
    }
  };

  // Build Generated UTM URL
  const generatedUtmUrl = (() => {
    try {
      const url = new URL(utmStoreUrl || window.location.origin);
      if (utmCampaign) url.searchParams.set('utm_campaign', utmCampaign.trim());
      if (utmSource) url.searchParams.set('utm_source', utmSource.trim());
      if (utmMedium) url.searchParams.set('utm_medium', utmMedium.trim());
      if (utmTerm) url.searchParams.set('utm_term', utmTerm.trim());
      return url.toString();
    } catch {
      return `${utmStoreUrl}?utm_campaign=${encodeURIComponent(utmCampaign)}&utm_source=${encodeURIComponent(utmSource)}&utm_medium=${encodeURIComponent(utmMedium)}`;
    }
  })();

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedUtmUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div style={{ maxWidth: 1200, margin: '24px auto', padding: '0 16px' }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px', color: '#0f172a' }}>
          🏷️ Marketing, Offers &amp; Campaign Tools
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Manage discount coupons, 10% Online-Payment rewards, campaign launch banners with countdowns, and UTM tracking links (PDF Page 2 &amp; 3).
        </p>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            background: '#ecfdf5',
            color: '#065f46',
            borderRadius: 8,
            border: '1px solid #a7f3d0',
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          ✓ {successMsg}
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            background: '#fef2f2',
            color: '#991b1b',
            borderRadius: 8,
            border: '1px solid #fecaca',
            fontWeight: 500,
            fontSize: 13,
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Sub Tabs */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '2px solid #e2e8f0',
          marginBottom: 20,
        }}
      >
        {[
          { id: 'coupons', label: `🎟️ Discounts & Coupons (${coupons.length})` },
          { id: 'banners', label: `📢 Campaign Banners & Alerts (${banners.length})` },
          { id: 'utm-generator', label: '🎯 Campaign UTM Link Generator' },
        ].map((tab) => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              style={{
                padding: '10px 18px',
                border: 'none',
                background: 'transparent',
                borderBottom: isActive ? '3px solid #2563eb' : '3px solid transparent',
                color: isActive ? '#2563eb' : '#64748b',
                fontWeight: isActive ? 700 : 500,
                fontSize: 14,
                cursor: 'pointer',
                marginBottom: -2,
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ===================== SUBTAB 1: COUPONS & DISCOUNTS ===================== */}
      {activeSubTab === 'coupons' && (
        <div>
          {/* Prepaid Notice Box (PDF Page 3) */}
          <div
            style={{
              padding: '14px 18px',
              borderRadius: 10,
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1e40af',
              marginBottom: 20,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <strong>💳 Online-Payment / Prepaid 10% Discount Capability (PDF Page 3):</strong>
              <p style={{ margin: '4px 0 0', color: '#1d4ed8', fontSize: 12 }}>
                Reward customers for paying online (Debit/Credit Card, Gateway) while keeping Cash on Delivery (COD) available.
                Marking a coupon as <em>Prepaid Only</em> automatically excludes it when customers choose Cash on Delivery.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCouponForm({
                  code: 'PREPAID10',
                  discountType: 'percentage',
                  discountValue: '10',
                  minPurchase: '0',
                  expiresAt: '',
                  isPrepaidOnly: true,
                  description: '10% instant discount when paying online with card or gateway',
                  isActive: true,
                });
                setIsCouponModalOpen(true);
              }}
              style={{
                padding: '8px 14px',
                borderRadius: 6,
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              ⚡ Quick-Add PREPAID10 Offer
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a' }}>
              Configured Coupons &amp; Offers
            </h3>
            <button
              type="button"
              onClick={() => {
                setCouponForm({
                  code: '',
                  discountType: 'percentage',
                  discountValue: '10',
                  minPurchase: '',
                  expiresAt: '',
                  isPrepaidOnly: false,
                  description: '',
                  isActive: true,
                });
                setIsCouponModalOpen(true);
              }}
              style={{
                padding: '8px 16px',
                borderRadius: 6,
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              + Create Coupon
            </button>
          </div>

          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
            }}
          >
            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
                Loading coupons…
              </div>
            ) : coupons.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>
                <p style={{ margin: '0 0 12px' }}>No coupons created yet for this store.</p>
                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(true)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Create First Coupon
                </button>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                    <th style={{ padding: '12px 16px' }}>Code</th>
                    <th style={{ padding: '12px 16px' }}>Discount</th>
                    <th style={{ padding: '12px 16px' }}>Payment Eligibility</th>
                    <th style={{ padding: '12px 16px' }}>Min Spend</th>
                    <th style={{ padding: '12px 16px' }}>Expiry</th>
                    <th style={{ padding: '12px 16px' }}>Status</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            background: '#f1f5f9',
                            padding: '3px 8px',
                            borderRadius: 6,
                            color: '#0f172a',
                            border: '1px dashed #cbd5e1',
                          }}
                        >
                          {c.code}
                        </span>
                        {c.description && (
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                            {c.description}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: '#16a34a' }}>
                        {c.discountType === 'percentage'
                          ? `${parseFloat(c.discountValue)}% OFF`
                          : `Rs. ${parseFloat(c.discountValue).toFixed(2)} OFF`}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {c.isPrepaidOnly ? (
                          <span
                            style={{
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              padding: '2px 8px',
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                              border: '1px solid #bfdbfe',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            💳 Online Cards Only (Excludes COD)
                          </span>
                        ) : (
                          <span style={{ color: '#475569', fontSize: 12 }}>
                            All Payment Methods (COD &amp; Online)
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#475569' }}>
                        {c.minPurchase ? `Rs. ${parseFloat(c.minPurchase).toFixed(2)}` : 'None'}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#475569' }}>
                        {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'Never expires'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(c)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            border: 'none',
                            cursor: 'pointer',
                            background: c.isActive ? '#dcfce7' : '#f1f5f9',
                            color: c.isActive ? '#15803d' : '#64748b',
                            textTransform: 'uppercase',
                          }}
                        >
                          {c.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 6,
                            background: '#fef2f2',
                            color: '#b91c1c',
                            border: '1px solid #fecaca',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ===================== SUBTAB 2: BANNERS & CAMPAIGNS ===================== */}
      {activeSubTab === 'banners' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '1.15rem', color: '#0f172a' }}>
                Storefront Campaigns &amp; Launch Alerts (Page 2)
              </h3>
              <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                Schedule 11.11, Flash Sales, and Eid campaigns with urgency alerts (&quot;Starts tomorrow&quot;, &quot;Sale is live&quot;, &quot;Ends tonight&quot;).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsBannerModalOpen(true)}
              style={{
                padding: '8px 16px',
                borderRadius: 6,
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              + Create Campaign Banner
            </button>
          </div>

          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
            }}
          >
            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
                Loading campaigns…
              </div>
            ) : banners.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>
                <p style={{ margin: '0 0 12px' }}>No campaign banners configured yet.</p>
                <button
                  type="button"
                  onClick={() => setIsBannerModalOpen(true)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Schedule Campaign Banner
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16, padding: 16 }}>
                {banners.map((b) => (
                  <div
                    key={b.id}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      overflow: 'hidden',
                      background: '#fff',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {/* Image Preview */}
                    <div
                      style={{
                        height: 120,
                        background: '#f1f5f9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                        backgroundImage: b.imageUrl ? `url(${b.imageUrl})` : 'none',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      {!b.imageUrl && (
                        <span style={{ fontSize: 24, color: '#94a3b8' }}>🖼️ No Image</span>
                      )}
                      {b.countdownAlert && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 8,
                            left: 8,
                            padding: '3px 8px',
                            background: '#dc2626',
                            color: '#fff',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                          }}
                        >
                          ⏰ {b.countdownAlert}
                        </span>
                      )}
                    </div>

                    <div style={{ padding: 14, flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <strong style={{ fontSize: 14, color: '#0f172a' }}>{b.title}</strong>
                        <span
                          style={{
                            fontSize: 10,
                            padding: '1px 6px',
                            borderRadius: 4,
                            background: '#f1f5f9',
                            color: '#475569',
                            textTransform: 'uppercase',
                            fontWeight: 600,
                          }}
                        >
                          {b.placement}
                        </span>
                      </div>

                      {b.linkUrl && (
                        <div style={{ fontSize: 11, color: '#2563eb', wordBreak: 'break-all' }}>
                          🔗 {b.linkUrl}
                        </div>
                      )}

                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                        Schedule:{' '}
                        <strong>
                          {b.startsAt ? new Date(b.startsAt).toLocaleDateString() : 'Immediate'}
                        </strong>{' '}
                        to{' '}
                        <strong>
                          {b.endsAt ? new Date(b.endsAt).toLocaleDateString() : 'Ongoing'}
                        </strong>
                      </div>

                      <div
                        style={{
                          marginTop: 'auto',
                          paddingTop: 10,
                          borderTop: '1px solid #f1f5f9',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleBanner(b)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            border: 'none',
                            cursor: 'pointer',
                            background: b.isActive ? '#dcfce7' : '#f1f5f9',
                            color: b.isActive ? '#15803d' : '#64748b',
                          }}
                        >
                          {b.isActive ? 'Active' : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBanner(b)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            background: '#fef2f2',
                            color: '#b91c1c',
                            border: '1px solid #fecaca',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== SUBTAB 3: UTM CAMPAIGN GENERATOR ===================== */}
      {activeSubTab === 'utm-generator' && (
        <div style={{ maxWidth: 840 }}>
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: '1.2rem', color: '#0f172a' }}>
              🎯 Campaign UTM Tracking URL Builder
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: 13, color: '#64748b' }}>
              Generate tracking links for 11.11 social ads, influencer campaigns, and newsletters.
              When customers open your store through these URLs, their orders and POS sales automatically record
              campaign attribution tags and feed into your Dashboard analytics.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Store Landing Page URL *
                </label>
                <input
                  type="text"
                  value={utmStoreUrl}
                  onChange={(e) => setUtmStoreUrl(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Campaign Name (utm_campaign) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. 11_11_mega_sale, black_friday"
                  value={utmCampaign}
                  onChange={(e) => setUtmCampaign(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Campaign Source (utm_source) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. facebook, instagram, tiktok, google"
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Campaign Medium (utm_medium) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. cpc, story, reel, email, influencer"
                  value={utmMedium}
                  onChange={(e) => setUtmMedium(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Ad Term / Audience (utm_term)
                </label>
                <input
                  type="text"
                  placeholder="e.g. running_shoes, broad_audience"
                  value={utmTerm}
                  onChange={(e) => setUtmTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            {/* Ready to Share Box */}
            <div
              style={{
                background: '#f8fafc',
                padding: '16px',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
                  Ready-to-Share Tracking Link:
                </span>
                <button
                  type="button"
                  onClick={copyToClipboard}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    background: copied ? '#16a34a' : '#0f172a',
                    color: '#fff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {copied ? '✓ Copied!' : '📋 Copy URL'}
                </button>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  background: '#fff',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontFamily: 'monospace',
                  fontSize: 12,
                  color: '#0f172a',
                  wordBreak: 'break-all',
                }}
              >
                {generatedUtmUrl}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== MODAL: CREATE COUPON ===================== */}
      {isCouponModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              width: '100%',
              maxWidth: 540,
              padding: 24,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>
                Create Store Discount Coupon
              </h3>
              <button
                type="button"
                onClick={() => setIsCouponModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCoupon}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PREPAID10, SAVE20, 1111SALE"
                    value={couponForm.code}
                    onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                      fontFamily: 'monospace',
                      fontWeight: 700,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Discount Type *
                  </label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      background: '#fff',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (Rs.)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Discount Value *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder={couponForm.discountType === 'percentage' ? 'e.g. 10' : 'e.g. 500'}
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Minimum Spend (Rs.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 2000 (optional)"
                    value={couponForm.minPurchase}
                    onChange={(e) => setCouponForm({ ...couponForm, minPurchase: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={couponForm.expiresAt}
                    onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                {/* Prepaid Only Checkbox (PDF Page 3 Key Feature) */}
                <div
                  style={{
                    gridColumn: 'span 2',
                    padding: '12px',
                    borderRadius: 8,
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                  }}
                >
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      fontSize: 13,
                      fontWeight: 700,
                      color: '#1e40af',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={couponForm.isPrepaidOnly}
                      onChange={(e) => setCouponForm({ ...couponForm, isPrepaidOnly: e.target.checked })}
                      style={{ marginTop: 2 }}
                    />
                    <div>
                      <span>💳 Online-Payment / Prepaid Only (10% off vs COD - Page 3)</span>
                      <p style={{ margin: '4px 0 0', fontSize: 11, fontWeight: 400, color: '#2563eb' }}>
                        If enabled, this coupon is restricted to Debit/Credit Card or Online Gateway payments and
                        is strictly excluded if the customer selects Cash on Delivery.
                      </p>
                    </div>
                  </label>
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Internal Description / Campaign Tag
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 11.11 Prepaid Online incentive"
                    value={couponForm.description}
                    onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  marginTop: 20,
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: 16,
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: '#f1f5f9',
                    color: '#475569',
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 20px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: CREATE BANNER ===================== */}
      {isBannerModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              width: '100%',
              maxWidth: 540,
              padding: 24,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>
                Create Campaign Banner (Page 2)
              </h3>
              <button
                type="button"
                onClick={() => setIsBannerModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBanner}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Campaign Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 11.11 Mega Sale — Up to 50% Off"
                    value={bannerForm.title}
                    onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Banner Image URL *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://example.com/banners/11-11-hero.jpg"
                    value={bannerForm.imageUrl}
                    onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Storefront Placement
                  </label>
                  <select
                    value={bannerForm.placement}
                    onChange={(e) => setBannerForm({ ...bannerForm, placement: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      background: '#fff',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="hero_banner">Hero Banner (Top)</option>
                    <option value="announcement_bar">Announcement Bar</option>
                    <option value="collection_tile">Collection Tile</option>
                    <option value="popup">Campaign Pop-up</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Countdown / Launch Alert Tag
                  </label>
                  <select
                    value={bannerForm.countdownAlert}
                    onChange={(e) => setBannerForm({ ...bannerForm, countdownAlert: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      background: '#fff',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="Sale is live">Sale is live</option>
                    <option value="Starts tomorrow">Starts tomorrow</option>
                    <option value="Ends tonight">Ends tonight</option>
                    <option value="Black Friday Deals">Black Friday Deals</option>
                    <option value="11.11 Flash Sale">11.11 Flash Sale</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Start Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={bannerForm.startsAt}
                    onChange={(e) => setBannerForm({ ...bannerForm, startsAt: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    End Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={bannerForm.endsAt}
                    onChange={(e) => setBannerForm({ ...bannerForm, endsAt: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Target Destination URL (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="/collections/sale or https://..."
                    value={bannerForm.linkUrl}
                    onChange={(e) => setBannerForm({ ...bannerForm, linkUrl: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  marginTop: 20,
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: 16,
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsBannerModalOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: '#f1f5f9',
                    color: '#475569',
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 20px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Schedule Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
