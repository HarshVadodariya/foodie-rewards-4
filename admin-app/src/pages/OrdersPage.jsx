// src/pages/OrdersPage.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { adminAPI } from '../api/client';

const STATUS_LABELS = {
  PLACED: 'Placed',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const STATUS_BADGE = {
  PLACED: 'badge-new',
  PREPARING: 'badge-pending',
  OUT_FOR_DELIVERY: 'badge-pending',
  DELIVERED: 'badge-done',
  CANCELLED: '',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState([]);
  const [filter, setFilter] = useState({ restaurantId: '', status: '' });

  useEffect(() => {
    adminAPI.restaurants().then(({ data }) => setRestaurants(data));
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 15, ...filter };
    Object.keys(params).forEach(k => !params[k] && delete params[k]);
    adminAPI.orders(params)
      .then(({ data }) => {
        setOrders(data.orders);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, filter]);

  useEffect(() => { load(); }, [load]);

  function handleFilterChange(k, v) {
    setFilter(f => ({ ...f, [k]: v }));
    setPage(1);
  }

  return (
    <div className="fade-in">
      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <select
          className="form-input"
          style={{ width: 'auto', minWidth: 200 }}
          value={filter.restaurantId}
          onChange={e => handleFilterChange('restaurantId', e.target.value)}
        >
          <option value="">All Restaurants</option>
          {restaurants.map(r => <option key={r.id} value={r.id}>{r.emoji} {r.name}</option>)}
        </select>
        <select
          className="form-input"
          style={{ width: 'auto', minWidth: 180 }}
          value={filter.status}
          onChange={e => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>{total} orders total</span>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Restaurant</th>
              <th>Items</th>
              <th>Total</th>
              <th>Date</th>
              <th>Reviews</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '36px 0' }}>
                <div style={{ width: 24, height: 24, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto' }} />
              </td></tr>
            )}
            {!loading && orders.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--muted)', padding: '36px 0' }}>No orders found</td></tr>
            )}
            {!loading && orders.map(o => (
              <tr key={o.id}>
                <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--muted)' }}>
                  #{o.id.slice(-6).toUpperCase()}
                </td>
                <td>
                  <div style={{ fontWeight: 500 }}>{o.user.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{o.user.email}</div>
                </td>
                <td style={{ fontSize: 13 }}>{o.restaurant.emoji} {o.restaurant.name}</td>
                <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--muted)', fontSize: 12 }}>
                  {o.items.map(i => `${i.dish.name} ×${i.quantity}`).join(', ')}
                </td>
                <td><strong style={{ color: 'var(--accent)' }}>₹{o.total.toFixed(0)}</strong></td>
                <td style={{ color: 'var(--muted)', fontSize: 12, whiteSpace: 'nowrap' }}>
                  {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </td>
                <td>
                  <span className={`badge ${o.pendingReviews === 0 ? 'badge-done' : 'badge-pending'}`}>
                    {o.pendingReviews === 0 ? 'All reviewed' : `${o.pendingReviews} pending`}
                  </span>
                </td>
                <td>
                  <span className={`badge ${STATUS_BADGE[o.status] || ''}`}>
                    {STATUS_LABELS[o.status] || o.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20 }}>
          <button className="btn btn-outline btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
            ← Prev
          </button>
          <span style={{ fontSize: 13, color: 'var(--muted)', display: 'flex', alignItems: 'center' }}>
            Page {page} of {totalPages}
          </span>
          <button className="btn btn-outline btn-sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
