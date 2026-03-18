// src/pages/CustomersPage.jsx
import React, { useEffect, useState } from 'react';
import { adminAPI } from '../api/client';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    adminAPI.customers()
      .then(({ data }) => setCustomers(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter(c =>
    !search ||
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fade-in">
      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        <div className="card stat-card">
          <div className="stat-label">Total Customers</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{customers.length}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Total Reviews Given</div>
          <div className="stat-value" style={{ color: 'var(--green)' }}>
            {customers.reduce((s, c) => s + c._count.reviews, 0)}
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Total Orders Placed</div>
          <div className="stat-value">
            {customers.reduce((s, c) => s + c._count.orders, 0)}
          </div>
        </div>
      </div>

      {/* Search */}
      <div style={{ marginBottom: 16 }}>
        <input
          className="form-input"
          style={{ maxWidth: 340 }}
          placeholder="Search by name or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Orders</th>
              <th>Reviews</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '36px 0' }}>
                <div style={{ width: 24, height: 24, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto' }} />
              </td></tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: '36px 0' }}>
                {search ? 'No matching customers' : 'No customers yet'}
              </td></tr>
            )}
            {!loading && filtered.map(c => (
              <tr key={c.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: '50%',
                      background: 'var(--accent-light)', border: '1px solid var(--accent-border)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 13, fontWeight: 600, color: 'var(--accent)', flexShrink: 0,
                    }}>
                      {c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <strong style={{ fontWeight: 500 }}>{c.name}</strong>
                  </div>
                </td>
                <td style={{ color: 'var(--muted)', fontSize: 13 }}>{c.email}</td>
                <td style={{ color: 'var(--muted)', fontSize: 13 }}>{c.phone || '—'}</td>
                <td>
                  <strong style={{ color: 'var(--accent)' }}>{c._count.orders}</strong>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <strong style={{ color: 'var(--green)' }}>{c._count.reviews}</strong>
                    {c._count.orders > 0 && (
                      <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                        ({Math.round((c._count.reviews / c._count.orders) * 100)}% rate)
                      </span>
                    )}
                  </div>
                </td>
                <td style={{ color: 'var(--muted)', fontSize: 12, whiteSpace: 'nowrap' }}>
                  {new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
