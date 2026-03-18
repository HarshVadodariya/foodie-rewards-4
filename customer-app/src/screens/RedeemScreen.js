// src/screens/RedeemScreen.js
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { restaurantAPI, rewardAPI } from '../api/client';

export default function RedeemScreen() {
  const { restaurantId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState(null);
  const [claimed, setClaimed] = useState({});
  const [error, setError] = useState('');
  const [points, setPoints] = useState(0);

  useEffect(() => {
    restaurantAPI.rewardsSummary(restaurantId)
      .then(({ data: d }) => { setData(d); setPoints(d.points); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [restaurantId]);

  async function handleRedeem(item) {
    setError('');
    setRedeeming(item.id);
    try {
      const { data: res } = await rewardAPI.redeem(item.id);
      setPoints(res.remainingPoints);
      setClaimed(c => ({ ...c, [item.id]: true }));
    } catch (err) {
      setError(err.response?.data?.error || 'Redemption failed');
    } finally {
      setRedeeming(null);
    }
  }

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;

  return (
    <div className="screen fade-up">
      <div className="topbar">
        <button className="back-btn" onClick={() => navigate('/rewards')}>← Back</button>
        <span className="topbar-title">Redeem Rewards</span>
        <span />
      </div>

      {/* Points display */}
      <div style={{ margin: '16px 16px 0', background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '18px 20px' }}>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>Your points</div>
        <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 36, fontWeight: 700, color: 'var(--accent)' }}>{points}</div>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>available to spend</div>
      </div>

      {error && (
        <div style={{
          margin: '12px 16px 0', background: 'rgba(224,82,82,.1)', border: '1px solid rgba(224,82,82,.3)',
          color: 'var(--red)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 13,
        }}>{error}</div>
      )}

      <div className="section-label">Available Rewards</div>
      <div style={{ padding: '0 16px' }}>
        {data?.redeemItems?.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--muted)', fontSize: 14 }}>
            No rewards available at this restaurant yet.
          </div>
        )}
        {data?.redeemItems?.map(item => {
          const canRedeem = points >= item.pointsNeeded && !claimed[item.id];
          const isClaimed = claimed[item.id];

          return (
            <div key={item.id} className="card" style={{ marginBottom: 12, padding: 16 }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
                <span style={{ fontSize: 32 }}>{item.emoji}</span>
                <div>
                  <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 15, fontWeight: 600, marginBottom: 3 }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>⭐ {item.pointsNeeded} points required</div>
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, marginBottom: 12, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', background: isClaimed ? 'var(--green)' : 'var(--accent)',
                  borderRadius: 2, width: `${Math.min(100, (points / item.pointsNeeded) * 100)}%`,
                  transition: 'width 0.4s ease',
                }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {isClaimed ? 'Claimed!' : `${Math.max(0, item.pointsNeeded - points)} more pts needed`}
                </span>
                <button
                  onClick={() => handleRedeem(item)}
                  disabled={!canRedeem || redeeming === item.id}
                  style={{
                    padding: '8px 18px', borderRadius: 'var(--radius-sm)', fontSize: 13, fontWeight: 500,
                    background: isClaimed
                      ? 'rgba(76,175,125,.1)' : canRedeem
                        ? 'rgba(232,160,69,.15)' : 'var(--bg3)',
                    border: isClaimed
                      ? '1px solid rgba(76,175,125,.3)' : canRedeem
                        ? '1px solid rgba(232,160,69,.35)' : '1px solid var(--border2)',
                    color: isClaimed ? 'var(--green)' : canRedeem ? 'var(--accent)' : 'var(--muted)',
                    cursor: canRedeem ? 'pointer' : 'default',
                    opacity: redeeming === item.id ? 0.6 : 1,
                  }}
                >
                  {isClaimed ? '✓ Claimed' : redeeming === item.id ? 'Redeeming...' : canRedeem ? 'Redeem' : 'Need more pts'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
