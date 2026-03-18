// src/screens/OrdersScreen.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderAPI } from '../api/client';

export default function OrdersScreen() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('pending');

  useEffect(() => {
    orderAPI.myOrders()
      .then(({ data }) => setOrders(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const pending = orders.filter(o => o.pendingReviews > 0);
  const completed = orders.filter(o => o.pendingReviews === 0);
  const list = tab === 'pending' ? pending : completed;

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;

  return (
    <div className="screen fade-up">
      <div className="topbar">
        <span className="topbar-title">My Orders</span>
        <span />
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, padding: '14px 16px' }}>
        {[
          { key: 'pending', label: `Pending Review (${pending.length})` },
          { key: 'done', label: `Completed (${completed.length})` },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              flex: 1, padding: '9px', background: tab === t.key ? 'rgba(232,160,69,.1)' : 'var(--bg3)',
              border: tab === t.key ? '1px solid rgba(232,160,69,.3)' : '1px solid var(--border2)',
              color: tab === t.key ? 'var(--accent)' : 'var(--muted)',
              borderRadius: 'var(--radius-sm)', fontSize: 13, fontWeight: tab === t.key ? 500 : 400,
              transition: 'all 0.15s',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ padding: '0 16px' }}>
        {list.length === 0 && (
          <div style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--muted)', fontSize: 14 }}>
            {tab === 'pending' ? 'No pending reviews 🎉' : 'No completed orders yet'}
          </div>
        )}

        {list.map(order => (
          <div key={order.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div>
                <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 15, fontWeight: 600, marginBottom: 2 }}>
                  {order.restaurant.emoji} {order.restaurant.name}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                  {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  {' · '}₹{order.total.toFixed(0)}
                </div>
              </div>
              <span className={`badge ${order.pendingReviews > 0 ? 'badge-pending' : 'badge-done'}`}>
                {order.pendingReviews > 0 ? 'Review Pending' : 'Reviewed'}
              </span>
            </div>

            <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>
              {order.items.map(i => i.dish.name).join(', ')}
            </div>

            {order.pendingReviews > 0 ? (
              <button
                style={{
                  background: 'rgba(232,160,69,.1)', border: '1px solid rgba(232,160,69,.3)',
                  color: 'var(--accent)', padding: '9px 16px', borderRadius: 'var(--radius-sm)',
                  fontSize: 13, fontWeight: 500,
                }}
                onClick={() => navigate(`/orders/${order.id}/review`)}
              >
                Write Reviews → earn ⭐{Math.floor(order.total * 0.1)} pts
              </button>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--green)' }}>
                ✓ All reviews submitted · +{Math.floor(order.total * 0.1)} pts earned
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
