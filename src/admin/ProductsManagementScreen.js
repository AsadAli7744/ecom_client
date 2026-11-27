import React, { useState, useEffect, useCallback } from 'react';
import {
  listStoreProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  listCategories,
  createCategory,
} from '../api/inventory';

export function ProductsManagementScreen({ storeId, onInspectBatches }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [onlyFeatured, setOnlyFeatured] = useState(false);

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Form State
  const initialForm = {
    name: '',
    sku: '',
    categoryId: '',
    salePrice: '',
    comparePrice: '',
    purchasePrice: '',
    expenseOnProduct: '',
    stockQuantity: 0,
    minStockLevel: 5,
    isFeatured: false,
    status: 'active',
    description: '',
    barcode: '',
  };
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    setError('');
    try {
      const [prods, cats] = await Promise.all([
        listStoreProducts(storeId),
        listCategories(storeId),
      ]);
      setProducts(Array.isArray(prods) ? prods : []);
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Show temporary alert banner
  const triggerSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Toggle Featured status inline (Pinning - Page 4)
  const handleToggleFeatured = async (product) => {
    try {
      const nextFeatured = !product.isFeatured;
      await updateProduct(storeId, product.id, { isFeatured: nextFeatured });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, isFeatured: nextFeatured } : p))
      );
      triggerSuccess(
        nextFeatured
          ? `⭐ "${product.name}" pinned to Featured Products.`
          : `Unpinned "${product.name}" from Featured.`
      );
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update featured status');
    }
  };

  // Toggle Status inline (ACTIVE / DRAFT)
  const handleToggleStatus = async (product) => {
    try {
      const nextStatus = product.status === 'active' ? 'draft' : 'active';
      await updateProduct(storeId, product.id, { status: nextStatus });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, status: nextStatus } : p))
      );
      triggerSuccess(`Status updated to "${nextStatus.toUpperCase()}" for ${product.name}`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to toggle status');
    }
  };

  // Delete product
  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Are you sure you want to delete product "${product.name}" (${product.sku})?`)) {
      return;
    }
    try {
      await deleteProduct(storeId, product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      triggerSuccess(`Product "${product.name}" deleted.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete product');
    }
  };

  // Open Create Modal
  const openCreateModal = () => {
    setFormData({
      ...initialForm,
      categoryId: categories.length > 0 ? categories[0].id : '',
    });
    setEditingProduct(null);
    setIsAddOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      categoryId: product.categoryId || (categories.length > 0 ? categories[0].id : ''),
      salePrice: parseFloat(product.salePrice).toFixed(2),
      comparePrice: product.comparePrice ? parseFloat(product.comparePrice).toFixed(2) : '',
      purchasePrice: product.purchasePrice ? parseFloat(product.purchasePrice).toFixed(2) : '0.00',
      expenseOnProduct: product.expenseOnProduct ? parseFloat(product.expenseOnProduct).toFixed(2) : '0.00',
      stockQuantity: product.stockQuantity ?? 0,
      minStockLevel: product.minStockLevel ?? 5,
      isFeatured: !!product.isFeatured,
      status: product.status || 'active',
      description: product.description || '',
      barcode: product.barcode || '',
    });
    setIsAddOpen(true);
  };

  // Save Product (Create or Update)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: formData.name,
        sku: formData.sku,
        categoryId: formData.categoryId,
        salePrice: formData.salePrice,
        comparePrice: formData.comparePrice ? formData.comparePrice : null,
        purchasePrice: formData.purchasePrice || '0.00',
        expenseOnProduct: formData.expenseOnProduct || '0.00',
        stockQuantity: parseInt(formData.stockQuantity, 10) || 0,
        minStockLevel: parseInt(formData.minStockLevel, 10) || 5,
        isFeatured: formData.isFeatured,
        status: formData.status,
        description: formData.description,
        barcode: formData.barcode,
      };

      if (editingProduct) {
        await updateProduct(storeId, editingProduct.id, payload);
        triggerSuccess(`Product "${formData.name}" successfully updated.`);
      } else {
        await createProduct(storeId, payload);
        triggerSuccess(`Product "${formData.name}" successfully created.`);
      }

      setIsAddOpen(false);
      setEditingProduct(null);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  // Add Category Handler
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const cat = await createCategory(storeId, { name: newCategoryName.trim() });
      setCategories((prev) => [...prev, cat]);
      setFormData((prev) => ({ ...prev, categoryId: cat.id }));
      setNewCategoryName('');
      setIsCategoryModalOpen(false);
      triggerSuccess(`Category "${cat.name}" added successfully.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create category');
    }
  };

  // Filtering
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'ALL' || p.categoryId === selectedCategory;
    const matchesStatus =
      selectedStatus === 'ALL' || p.status === selectedStatus;
    const matchesFeatured = !onlyFeatured || p.isFeatured;
    return matchesSearch && matchesCategory && matchesStatus && matchesFeatured;
  });

  return (
    <div style={{ maxWidth: 1200, margin: '24px auto', padding: '0 16px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px', color: '#0f172a' }}>
            🛍️ Products & Catalog Merchandising
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
            Manage store catalog, regular vs compare pricing, stock thresholds, and pin Featured collections (PDF Page 1 &amp; 4).
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            style={{
              padding: '9px 16px',
              borderRadius: 8,
              background: '#f1f5f9',
              color: '#334155',
              border: '1px solid #cbd5e1',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            📁 + Category
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            style={{
              padding: '9px 18px',
              borderRadius: 8,
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(37, 99, 235, 0.2)',
            }}
          >
            + Add New Product
          </button>
        </div>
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

      {/* Filter and Search Bar */}
      <div
        style={{
          background: '#fff',
          padding: '16px 20px',
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          marginBottom: 20,
          display: 'flex',
          gap: 14,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <div style={{ flex: '1 1 240px' }}>
          <input
            type="text"
            placeholder="Search by product name, SKU, or barcode…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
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
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              background: '#fff',
            }}
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              background: '#fff',
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
            color: '#334155',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={onlyFeatured}
            onChange={(e) => setOnlyFeatured(e.target.checked)}
          />
          ⭐ Featured Only
        </label>

        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#64748b' }}>
          Showing <strong>{filteredProducts.length}</strong> of {products.length} products
        </span>
      </div>

      {/* Catalog Table */}
      <div
        style={{
          background: '#fff',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
            Loading store catalog…
          </div>
        ) : filteredProducts.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>
            <p style={{ margin: '0 0 12px', fontSize: 15 }}>No products matched your filters.</p>
            <button
              type="button"
              onClick={openCreateModal}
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
              + Create First Product
            </button>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '12px 16px', width: 40 }}>Pin</th>
                <th style={{ padding: '12px 16px' }}>Product</th>
                <th style={{ padding: '12px 16px' }}>SKU / Category</th>
                <th style={{ padding: '12px 16px' }}>Sale Price</th>
                <th style={{ padding: '12px 16px' }}>Stock &amp; Safety</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const saleP = parseFloat(p.salePrice || 0);
                const compP = p.comparePrice ? parseFloat(p.comparePrice) : null;
                const hasDiscount = compP && compP > saleP;
                const savingsPct = hasDiscount
                  ? Math.round(((compP - saleP) / compP) * 100)
                  : 0;

                const isLow = p.stockQuantity <= (p.minStockLevel || 5);
                const isOut = p.stockQuantity === 0;

                return (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    {/* Featured Pin Button */}
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <button
                        type="button"
                        title={p.isFeatured ? 'Pinned (Click to unpin)' : 'Click to pin as Featured'}
                        onClick={() => handleToggleFeatured(p)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          fontSize: 18,
                          cursor: 'pointer',
                          filter: p.isFeatured ? 'none' : 'grayscale(100%) opacity(30%)',
                          transition: 'transform 0.1s',
                        }}
                      >
                        ⭐
                      </button>
                    </td>

                    {/* Product Name */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.name}</div>
                      {p.isFeatured && (
                        <span
                          style={{
                            fontSize: 10,
                            padding: '1px 6px',
                            background: '#fef3c7',
                            color: '#92400e',
                            borderRadius: 4,
                            fontWeight: 700,
                            display: 'inline-block',
                            marginTop: 2,
                          }}
                        >
                          FEATURED
                        </span>
                      )}
                    </td>

                    {/* SKU & Category */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontFamily: 'monospace', fontWeight: 600, color: '#334155' }}>
                        {p.sku}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {p.category?.name || 'Uncategorized'}
                      </div>
                    </td>

                    {/* Sale vs Compare Price */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>
                        Rs. {saleP.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                      {hasDiscount && (
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          <span style={{ textDecoration: 'line-through', marginRight: 4 }}>
                            Rs. {compP.toFixed(2)}
                          </span>
                          <span style={{ color: '#16a34a', fontWeight: 700 }}>
                            ({savingsPct}% off)
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Stock & Low-stock Urgency */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontWeight: 700,
                            color: isOut ? '#dc2626' : isLow ? '#d97706' : '#15803d',
                          }}
                        >
                          {p.stockQuantity} units
                        </span>
                        {isOut ? (
                          <span
                            style={{
                              fontSize: 10,
                              background: '#fee2e2',
                              color: '#991b1b',
                              padding: '1px 6px',
                              borderRadius: 4,
                              fontWeight: 700,
                            }}
                          >
                            OUT
                          </span>
                        ) : isLow ? (
                          <span
                            style={{
                              fontSize: 10,
                              background: '#fef3c7',
                              color: '#92400e',
                              padding: '1px 6px',
                              borderRadius: 4,
                              fontWeight: 700,
                            }}
                          >
                            LOW
                          </span>
                        ) : null}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        Safety alert min: {p.minStockLevel || 5}
                      </div>
                    </td>

                    {/* Status Toggle */}
                    <td style={{ padding: '12px 16px' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(p)}
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          border: 'none',
                          cursor: 'pointer',
                          background: p.status === 'active' ? '#dcfce7' : '#f1f5f9',
                          color: p.status === 'active' ? '#15803d' : '#475569',
                          textTransform: 'uppercase',
                        }}
                      >
                        {p.status}
                      </button>
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        {onInspectBatches && (
                          <button
                            type="button"
                            title="Inspect FIFO inventory layers and purchase history"
                            onClick={() => onInspectBatches(p.id)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: 6,
                              background: '#f8fafc',
                              color: '#4338ca',
                              border: '1px solid #c7d2fe',
                              fontSize: 12,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            📦 Batches
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 6,
                            background: '#f1f5f9',
                            color: '#334155',
                            border: '1px solid #cbd5e1',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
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
                          ✕
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isAddOpen && (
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
              maxWidth: 640,
              maxHeight: '90vh',
              overflowY: 'auto',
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
              <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a' }}>
                {editingProduct ? 'Edit Catalog Product' : 'Add New Catalog Product'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: 20,
                  cursor: 'pointer',
                  color: '#64748b',
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                {/* Product Name */}
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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

                {/* SKU */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    SKU Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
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

                {/* Category */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Category *
                  </label>
                  <select
                    required
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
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
                    <option value="" disabled>Select category…</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sale Price */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Sale Price (Rs.) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.salePrice}
                    onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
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

                {/* Compare Price */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Compare-At Price (Regular Rs.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 5000 (shows strike-through savings)"
                    value={formData.comparePrice}
                    onChange={(e) => setFormData({ ...formData, comparePrice: e.target.value })}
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

                {/* Purchase Cost Price */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Cost / Purchase Price (Rs.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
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

                {/* Stock Quantity */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Stock Units
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stockQuantity}
                    onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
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

                {/* Min Stock Safety Threshold (Page 1 & 4) */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Min Safety Stock Alert Level
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.minStockLevel}
                    onChange={(e) => setFormData({ ...formData, minStockLevel: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                  <span style={{ fontSize: 10, color: '#64748b' }}>
                    Triggers &quot;Low Stock Alert&quot; when quantity reaches this value.
                  </span>
                </div>

                {/* Status */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Catalog Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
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
                    <option value="active">Active (Visible)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                {/* Featured Pinning Checkbox (Page 4) */}
                <div style={{ gridColumn: 'span 2', padding: '10px 0' }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 13,
                      fontWeight: 700,
                      color: '#0f172a',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={formData.isFeatured}
                      onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                    />
                    ⭐ Pin to &quot;Featured Products&quot; collection (Page 4 discovery)
                  </label>
                </div>

                {/* Description */}
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                    Short Description
                  </label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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

              {/* Action Buttons */}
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
                  onClick={() => setIsAddOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: '#f1f5f9',
                    color: '#475569',
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: saving ? 'wait' : 'pointer',
                  }}
                >
                  {saving ? 'Saving…' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Category Quick Modal */}
      {isCategoryModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 110,
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 10,
              width: '100%',
              maxWidth: 420,
              padding: 20,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            }}
          >
            <h3 style={{ margin: '0 0 12px', fontSize: '1.1rem', color: '#0f172a' }}>
              Add New Product Category
            </h3>
            <form onSubmit={handleCreateCategory}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Footwear, Electronics, Accessories"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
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
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 6,
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Add Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
