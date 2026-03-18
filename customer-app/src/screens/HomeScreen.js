// src/screens/HomeScreen.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { restaurantAPI, rewardAPI, orderAPI } from '../api/client';

export default function HomeScreen() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [totalPts, setTotalPts] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      restaurantAPI.list(),
      rewardAPI.my(),
      orderAPI.myOrders(),
    ]).then(([rRes, ptsRes, ordRes]) => {
      setRestaurants(rRes.data);
      const pts = ptsRes.data.summary.reduce((s, r) => s + r.points, 0);
      setTotalPts(pts);
      const pending = ordRes.data.filter(o => o.pendingReviews > 0).length;
      setPendingCount(pending);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;

  return (
    <div className="screen fade-up">
      {/* Hero */}
      <div style={{
        background: 'linear-gradient(160deg, #1e1206 0%, #2a1a06 50%, #0f0f0f 100%)',
        padding: '32px 20px 28px', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: -50, right: -50,
          width: 220, height: 220, background: 'var(--accent)',
          opacity: 0.05, borderRadius: '50%',
        }} />
        <div style={{ fontSize: 11, letterSpacing: 2, color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 8 }}>
          Good to see you
        </div>
        <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: 28, fontWeight: 700, marginBottom: 4 }}>
          What are you craving? 👋
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>Order, review, and earn rewards.</p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'rgba(232,160,69,.12)', border: '1px solid rgba(232,160,69,.3)',
            color: 'var(--accent)', padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 500,
          }}>
            ⭐ {totalPts} pts earned
          </div>
          {pendingCount > 0 && (
            <div
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'rgba(76,175,125,.12)', border: '1px solid rgba(76,175,125,.3)',
                color: 'var(--green)', padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 500, cursor: 'pointer',
              }}
              onClick={() => navigate('/orders')}
            >
              📝 {pendingCount} review{pendingCount > 1 ? 's' : ''} pending
            </div>
          )}
        </div>
      </div>

      {/* Restaurants */}
      <div className="section-label">Nearby Restaurants</div>
      <div style={{ padding: '0 16px' }}>
        {restaurants.map(r => (
          <div
            key={r.id}
            className="card"
            style={{ marginBottom: 10, padding: 16, cursor: 'pointer', transition: 'border-color 0.2s' }}
            onClick={() => navigate(`/restaurant/${r.id}`)}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border2)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 52, height: 52, borderRadius: 12, background: 'var(--bg3)',
                border: '1px solid var(--border2)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 26, flexShrink: 0,
              }}>
                {r.emoji}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontFamily: 'Sora, sans-serif', fontSize: 15, fontWeight: 600, marginBottom: 2 }}>{r.name}</h3>
                <p style={{ fontSize: 12, color: 'var(--muted)' }}>{r.cuisine}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--accent)' }}>★ {r.rating || '4.5'}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.deliveryMin}–{r.deliveryMax} min</div>
              </div>
            </div>
            <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
              <span style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', padding: '3px 10px', borderRadius: 20, fontSize: 11, color: 'var(--muted)' }}>
                Min ₹{r.minOrder}
              </span>
              <span style={{ background: 'rgba(76,175,125,.1)', border: '1px solid rgba(76,175,125,.25)', padding: '3px 10px', borderRadius: 20, fontSize: 11, color: 'var(--green)' }}>
                Open Now
              </span>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
