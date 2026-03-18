// src/screens/RewardsScreen.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { rewardAPI } from '../api/client';

export default function RewardsScreen() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    rewardAPI.my()
      .then(({ data }) => { setSummary(data.summary); setHistory(data.history); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const totalPts = summary.reduce((s, r) => s + r.points, 0);

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;

  return (
    <div className="screen fade-up">
      <div className="topbar">
        <span className="topbar-title">My Rewards</span>
        <span style={{ fontSize: 13, color: 'var(--accent)' }}>⭐ {totalPts} pts</span>
      </div>

      {/* Total points banner */}
      <div style={{
        margin: '16px 16px 0', background: 'linear-gradient(135deg, #1e1206, #2a1a06)',
        border: '1px solid rgba(232,160,69,.25)', borderRadius: 'var(--radius)', padding: '20px 20px',
      }}>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>Total Points</div>
        <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 40, fontWeight: 700, color: 'var(--accent)' }}>
          {totalPts}
        </div>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>across all restaurants</div>
      </div>

      <div className="section-label">Points by Restaurant</div>
      <div style={{ padding: '0 16px' }}>
        {summary.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--muted)', fontSize: 14 }}>
            No reward points yet. Order and review to earn!
          </div>
        )}
        {summary.map(r => (
          <div
            key={r.restaurant.id}
            className="card"
            style={{ marginBottom: 10, padding: 16, cursor: 'pointer', transition: 'border-color 0.2s' }}
            onClick={() => navigate(`/rewards/${r.restaurant.id}/redeem`)}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(232,160,69,.4)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 10, background: 'var(--bg3)',
                  border: '1px solid var(--border2)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 22, flexShrink: 0,
                }}>
                  {r.restaurant.emoji}
                </div>
                <div>
                  <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 14, fontWeight: 600, marginBottom: 2 }}>
                    {r.restaurant.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{r.points} points available</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 22, fontWeight: 700, color: 'var(--accent)' }}>
                  {r.points}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Redeem →</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent history */}
      {history.length > 0 && (
        <>
          <div className="section-label">Recent Activity</div>
          <div style={{ padding: '0 16px' }}>
            <div className="card">
              {history.slice(0, 6).map((h, i) => (
                <div key={h.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '11px 16px',
                  borderBottom: i < Math.min(history.length, 6) - 1 ? '1px solid var(--border)' : 'none',
                }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{h.description}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                      {h.restaurant.name} · {new Date(h.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                  <div style={{
                    fontFamily: 'Sora, sans-serif', fontSize: 15, fontWeight: 700,
                    color: h.type === 'EARNED' ? 'var(--green)' : 'var(--red)',
                  }}>
                    {h.type === 'EARNED' ? '+' : ''}{h.points}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
