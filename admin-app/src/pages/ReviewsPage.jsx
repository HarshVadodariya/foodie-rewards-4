// src/pages/ReviewsPage.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { adminAPI } from '../api/client';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState([]);
  const [filter, setFilter] = useState({ restaurantId: '', rating: '' });

  useEffect(() => {
    adminAPI.restaurants().then(({ data }) => setRestaurants(data));
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 15, ...filter };
    Object.keys(params).forEach(k => !params[k] && delete params[k]);
    adminAPI.reviews(params)
      .then(({ data }) => {
        setReviews(data.reviews);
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

  // Rating distribution summary
  const ratingCounts = [5, 4, 3, 2, 1].map(r => ({
    rating: r,
    count: reviews.filter(rv => rv.rating === r).length,
  }));
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '—';

  return (
    <div className="fade-in">
      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        <div className="card stat-card">
          <div className="stat-label">Total Reviews</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{total}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Rating</div>
          <div className="stat-value" style={{ color: 'var(--green)' }}>{avgRating} ★</div>
        </div>
        <div className="card stat-card" style={{ padding: '14px 18px' }}>
          <div className="stat-label" style={{ marginBottom: 8 }}>Rating Distribution</div>
          {ratingCounts.map(({ rating, count }) => (
            <div key={rating} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
              <span style={{ fontSize: 11, color: 'var(--muted)', width: 14 }}>{rating}★</span>
              <div style={{ flex: 1, height: 5, background: 'var(--bg)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', background: 'var(--accent)', borderRadius: 3,
                  width: total > 0 ? `${(count / reviews.length) * 100}%` : '0%',
                }} />
              </div>
              <span style={{ fontSize: 11, color: 'var(--muted)', width: 20, textAlign: 'right' }}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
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
          style={{ width: 'auto', minWidth: 140 }}
          value={filter.rating}
          onChange={e => handleFilterChange('rating', e.target.value)}
        >
          <option value="">All Ratings</option>
          {[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{r} Stars</option>)}
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Dish</th>
              <th>Restaurant</th>
              <th>Rating</th>
              <th>Comment</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '36px 0' }}>
                <div style={{ width: 24, height: 24, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto' }} />
              </td></tr>
            )}
            {!loading && reviews.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: '36px 0' }}>No reviews found</td></tr>
            )}
            {!loading && reviews.map(r => (
              <tr key={r.id}>
                <td>
                  <div style={{ fontWeight: 500 }}>{r.user.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.user.email}</div>
                </td>
                <td>
                  <span style={{ marginRight: 6 }}>{r.dish.emoji}</span>
                  <span style={{ fontWeight: 500 }}>{r.dish.name}</span>
                </td>
                <td style={{ fontSize: 13, color: 'var(--muted)' }}>{r.dish.restaurant?.name}</td>
                <td>
                  <span className="stars" style={{ fontSize: 14 }}>{'★'.repeat(r.rating)}</span>
                  <span style={{ color: 'var(--muted)', fontSize: 11, marginLeft: 4 }}>({r.rating}/5)</span>
                </td>
                <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--muted)', fontSize: 13 }}>
                  {r.text ? `"${r.text}"` : <span style={{ fontStyle: 'italic' }}>No comment</span>}
                </td>
                <td style={{ color: 'var(--muted)', fontSize: 12, whiteSpace: 'nowrap' }}>
                  {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20 }}>
          <button className="btn btn-outline btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
          <span style={{ fontSize: 13, color: 'var(--muted)', display: 'flex', alignItems: 'center' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-outline btn-sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next →</button>
        </div>
      )}
    </div>
  );
}
