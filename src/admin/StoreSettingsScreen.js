import React, { useState, useEffect, useCallback } from 'react';
import { getStore, updateStore, listStoreMembers, addStoreMember, removeStoreMember } from '../api/stores';
import { listStaffUsers } from '../api/users';

export function StoreSettingsScreen({ storeId, currentUser }) {
  const [store, setStore] = useState(null);
  const [members, setMembers] = useState([]);
  const [availableStaff, setAvailableStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Store Edit State
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [storeActive, setStoreActive] = useState(true);
  const [savingStore, setSavingStore] = useState(false);
  const [copiedSubdomain, setCopiedSubdomain] = useState(false);

  // Add Member Modal State
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState('store_manager');
  const [addingMember, setAddingMember] = useState(false);

  const canManageStaff =
    currentUser?.role === 'super_admin' || currentUser?.role === 'store_admin';

  const loadData = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    setError('');
    try {
      const [sData, mList, staffList] = await Promise.all([
        getStore(storeId),
        listStoreMembers(storeId),
        canManageStaff ? listStaffUsers().catch(() => []) : Promise.resolve([]),
      ]);
      setStore(sData);
      setStoreName(sData.name || '');
      setStoreSlug(sData.slug || '');
      setCustomDomain(sData.customDomain || '');
      setStoreDescription(sData.description || '');
      setStoreActive(sData.isActive ?? true);
      setMembers(Array.isArray(mList) ? mList : []);
      setAvailableStaff(Array.isArray(staffList) ? staffList : []);
      if (staffList.length > 0) {
        setSelectedUserId(staffList[0].id);
      }
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load store settings');
    } finally {
      setLoading(false);
    }
  }, [storeId, canManageStaff]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const triggerSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleUpdateStore = async (e) => {
    e.preventDefault();
    if (!canManageStaff) return;
    setSavingStore(true);
    setError('');
    try {
      const updated = await updateStore(storeId, {
        name: storeName.trim(),
        slug: storeSlug.trim(),
        customDomain: customDomain.trim() || undefined,
        description: storeDescription.trim() || undefined,
        isActive: storeActive,
      });
      setStore(updated);
      triggerSuccess('Store configuration updated successfully.');
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to update store');
    } finally {
      setSavingStore(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUserId) {
      setError('Please select a staff member');
      return;
    }
    setAddingMember(true);
    setError('');
    try {
      await addStoreMember(storeId, {
        userId: selectedUserId,
        roleAtStore: selectedRole,
      });
      setIsAddMemberOpen(false);
      triggerSuccess('Staff member successfully assigned to store.');
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to assign staff member');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (member) => {
    const memberName = member.user
      ? [member.user.firstName, member.user.lastName].filter(Boolean).join(' ') || member.user.email
      : member.userId;

    if (!window.confirm(`Revoke store access for "${memberName}"?`)) {
      return;
    }
    try {
      await removeStoreMember(storeId, member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      triggerSuccess(`Access revoked for "${memberName}".`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to revoke staff access');
    }
  };

  return (
    <div style={{ maxWidth: 1000, margin: '24px auto', padding: '0 16px' }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px', color: '#0f172a' }}>
          ⚙️ Store Profile &amp; Staff Administration
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Manage merchant store details, active operational status, and staff access roles (PDF Page 1).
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

      {/* Role Permission Badge */}
      <div
        style={{
          padding: '12px 16px',
          borderRadius: 8,
          background: canManageStaff ? '#eff6ff' : '#fefce8',
          border: `1px solid ${canManageStaff ? '#bfdbfe' : '#fef08a'}`,
          marginBottom: 20,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span style={{ fontSize: 18 }}>{canManageStaff ? '🛡️' : 'ℹ️'}</span>
        <div>
          <strong style={{ color: canManageStaff ? '#1e40af' : '#854d0e' }}>
            Current Role: {currentUser?.role}
          </strong>
          <span style={{ color: canManageStaff ? '#1d4ed8' : '#713f12', marginLeft: 8 }}>
            {canManageStaff
              ? 'You have full administration privileges: store settings and staff management are unlocked.'
              : 'Store managers can view team members and manage store inventory, orders, and marketing tools.'}
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: 20 }}>
        {/* Store Profile Card */}
        <div
          style={{
            background: '#fff',
            borderRadius: 12,
            padding: 20,
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <h3 style={{ margin: '0 0 16px', fontSize: '1.15rem', color: '#0f172a' }}>
            Store Profile
          </h3>

          {store && (
            <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 14 }}>
              Store ID: <span style={{ fontFamily: 'monospace' }}>{store.id}</span>
            </div>
          )}

          {loading ? (
            <p style={{ color: '#64748b' }}>Loading store info…</p>
          ) : (
            <form onSubmit={handleUpdateStore}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Store Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={!canManageStaff}
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                    background: canManageStaff ? '#fff' : '#f8fafc',
                  }}
                />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Store Subdomain Slug *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="text"
                    required
                    disabled={!canManageStaff}
                    value={storeSlug}
                    onChange={(e) => setStoreSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                      fontFamily: 'monospace',
                      background: canManageStaff ? '#fff' : '#f8fafc',
                    }}
                  />
                  <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>.yourplatform.com</span>
                </div>
                <div
                  style={{
                    marginTop: 6,
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 12,
                  }}
                >
                  <span style={{ color: '#0f172a', fontFamily: 'monospace' }}>
                    🌐 https://{storeSlug || 'store'}.yourplatform.com
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`https://${storeSlug}.yourplatform.com`);
                      setCopiedSubdomain(true);
                      setTimeout(() => setCopiedSubdomain(false), 2000);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: copiedSubdomain ? '#16a34a' : '#2563eb',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontSize: 11,
                    }}
                  >
                    {copiedSubdomain ? '✓ Copied' : '📋 Copy Link'}
                  </button>
                </div>
              </div>

              {/* Custom Domain (e.g. from GoDaddy) */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Custom Domain (e.g. from GoDaddy)
                </label>
                <input
                  type="text"
                  disabled={!canManageStaff}
                  placeholder="shop.yourbrand.com or www.yourbrand.com"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value.toLowerCase().trim())}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                    fontFamily: 'monospace',
                    background: canManageStaff ? '#fff' : '#f8fafc',
                  }}
                />
                <div
                  style={{
                    marginTop: 6,
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    fontSize: 11,
                    color: '#1e40af',
                    lineHeight: 1.4,
                  }}
                >
                  <strong>💡 GoDaddy Custom Domain Setup:</strong>
                  <br />
                  1. In GoDaddy DNS Manager, add a <strong>CNAME</strong> record.
                  <br />
                  2. <strong>Host/Name:</strong> <code>shop</code> (or <code>www</code>) &rarr; <strong>Points to:</strong> <code>yourplatform.com</code>
                  <br />
                  3. Enter your domain above and click <strong>Save Store Details</strong>.
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Store Description
                </label>
                <textarea
                  rows={3}
                  disabled={!canManageStaff}
                  value={storeDescription}
                  onChange={(e) => setStoreDescription(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 13,
                    boxSizing: 'border-box',
                    background: canManageStaff ? '#fff' : '#f8fafc',
                  }}
                />
              </div>

              <div style={{ marginBottom: 18 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    fontWeight: 700,
                    color: '#0f172a',
                    cursor: canManageStaff ? 'pointer' : 'default',
                  }}
                >
                  <input
                    type="checkbox"
                    disabled={!canManageStaff}
                    checked={storeActive}
                    onChange={(e) => setStoreActive(e.target.checked)}
                  />
                  Store Active &amp; Accepting Orders
                </label>
              </div>

              {canManageStaff && (
                <button
                  type="submit"
                  disabled={savingStore}
                  style={{
                    width: '100%',
                    padding: '9px 16px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: savingStore ? 'wait' : 'pointer',
                  }}
                >
                  {savingStore ? 'Saving…' : 'Save Store Details'}
                </button>
              )}
            </form>
          )}
        </div>

        {/* Staff Administration Card (Page 1) */}
        <div
          style={{
            background: '#fff',
            borderRadius: 12,
            padding: 20,
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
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
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '1.15rem', color: '#0f172a' }}>
                Store Staff &amp; Team Permissions
              </h3>
              <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                Assigned team members for multi-tenant store operations.
              </p>
            </div>

            {canManageStaff && (
              <button
                type="button"
                onClick={() => setIsAddMemberOpen(true)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  background: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                + Assign Staff
              </button>
            )}
          </div>

          <div
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              overflow: 'hidden',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                  <th style={{ padding: '10px 14px' }}>Staff Member</th>
                  <th style={{ padding: '10px 14px' }}>Role at Store</th>
                  <th style={{ padding: '10px 14px' }}>Assigned Date</th>
                  {canManageStaff && (
                    <th style={{ padding: '10px 14px', textAlign: 'right' }}>Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {members.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                      No staff members assigned yet.
                    </td>
                  </tr>
                ) : (
                  members.map((m) => {
                    const u = m.user;
                    const displayName = u
                      ? [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email
                      : m.userId;

                    const isStoreAdmin = m.roleAtStore === 'store_admin';

                    return (
                      <tr key={m.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 14px' }}>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{displayName}</div>
                          {u?.email && (
                            <div style={{ fontSize: 11, color: '#64748b' }}>{u.email}</div>
                          )}
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                              background: isStoreAdmin ? '#e0e7ff' : '#f1f5f9',
                              color: isStoreAdmin ? '#3730a3' : '#334155',
                              textTransform: 'capitalize',
                            }}
                          >
                            {m.roleAtStore.replace('_', ' ')}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12 }}>
                          {m.createdAt ? new Date(m.createdAt).toLocaleDateString() : '—'}
                        </td>
                        {canManageStaff && (
                          <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m)}
                              style={{
                                padding: '3px 8px',
                                borderRadius: 4,
                                background: '#fef2f2',
                                color: '#b91c1c',
                                border: '1px solid #fecaca',
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Revoke
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Staff Member Modal */}
      {isAddMemberOpen && (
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
              maxWidth: 440,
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
                Assign Staff to Store
              </h3>
              <button
                type="button"
                onClick={() => setIsAddMemberOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddMember}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Select Staff User *
                </label>
                {availableStaff.length > 0 ? (
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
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
                    {availableStaff.map((u) => {
                      const name = [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email;
                      return (
                        <option key={u.id} value={u.id}>
                          {name} ({u.role}) — {u.email}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="Enter User UUID"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      boxSizing: 'border-box',
                    }}
                  />
                )}
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Assigned Store Role *
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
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
                  <option value="store_manager">Store Manager (Catalog, Inventory, Orders, Marketing)</option>
                  <option value="store_admin">Store Admin / Owner (Full Store &amp; Staff Control)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsAddMemberOpen(false)}
                  style={{
                    padding: '8px 14px',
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
                  disabled={addingMember}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 6,
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: addingMember ? 'wait' : 'pointer',
                  }}
                >
                  {addingMember ? 'Assigning…' : 'Assign to Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
