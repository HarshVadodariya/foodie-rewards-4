// src/screens/ReviewScreen.js
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { orderAPI, reviewAPI } from '../api/client';

export default function ReviewScreen() {
  const { id: orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!order);
  const [current, setCurrent] = useState(0);
  const [ratings, setRatings] = useState({});
  const [texts, setTexts] = useState({});
  const [hover, setHover] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [earnedPts, setEarnedPts] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!order) {
      orderAPI.detail(orderId)
        .then(({ data }) => setOrder(data))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [orderId, order]);

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;
  if (!order) return <div style={{ padding: 20, color: 'var(--muted)' }}>Order not found.</div>;

  // Dishes that still need a review
  const reviewedIds = order.reviewedDishIds || [];
  const pendingDishes = order.items
    .filter(i => !reviewedIds.includes(i.dishId))
    .map(i => i.dish);

  if (done) {
    return (
      <div style={{
        minHeight: '100dvh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '40px 24px', gap: 20, textAlign: 'center',
      }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%',
          background: 'rgba(76,175,125,.15)', border: '2px solid var(--green)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36,
        }}>🌟</div>
        <h2 style={{ fontFamily: 'Sora, sans-serif', fontSize: 24, fontWeight: 700 }}>Reviews Submitted!</h2>
        <p style={{ color: 'var(--muted)', fontSize: 14, maxWidth: 280, lineHeight: 1.6 }}>
          Your reviews help others make better choices. Thank you!
        </p>
        {earnedPts > 0 && (
          <div style={{
            background: 'rgba(232,160,69,.1)', border: '1px solid rgba(232,160,69,.3)',
            borderRadius: 'var(--radius)', padding: '16px 28px', textAlign: 'center',
          }}>
            <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 32, fontWeight: 700, color: 'var(--accent)' }}>
              +{earnedPts} pts
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>added to {order.restaurant?.name}</div>
          </div>
        )}
        <button className="cta-btn" style={{ maxWidth: 300 }} onClick={() => navigate('/')}>Back to Home</button>
        <button className="ghost-btn" style={{ maxWidth: 300 }} onClick={() => navigate('/rewards')}>
          View My Rewards →
        </button>
      </div>
    );
  }

  if (pendingDishes.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
        All dishes have been reviewed!
        <br />
        <button className="cta-btn" style={{ marginTop: 20 }} onClick={() => navigate('/orders')}>
          Back to Orders
        </button>
      </div>
    );
  }

  const dish = pendingDishes[current];
  const progress = ((current + 1) / pendingDishes.length) * 100;

  async function submitAll() {
    // Check all pending dishes are rated
    const unrated = pendingDishes.filter(d => !ratings[d.id]);
    if (unrated.length > 0) return;

    setSubmitting(true);
    setError('');
    try {
      const reviews = pendingDishes.map(d => ({
        dishId: d.id, rating: ratings[d.id], text: texts[d.id] || '',
      }));
      const { data } = await reviewAPI.submit(orderId, reviews);
      setEarnedPts(data.pointsEarned);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit reviews');
    } finally {
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (!ratings[dish.id]) return;
    if (current < pendingDishes.length - 1) {
      setCurrent(c => c + 1);
      setHover(0);
    } else {
      submitAll();
    }
  }

  return (
    <div className="screen fade-up">
      <div className="topbar">
        <button className="back-btn" onClick={() => navigate('/orders')}>← Back</button>
        <span className="topbar-title">Rate Your Order</span>
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>{current + 1}/{pendingDishes.length}</span>
      </div>

      {/* Progress */}
      <div style={{ height: 3, background: 'var(--border)', position: 'relative' }}>
        <div style={{
          height: '100%', background: 'var(--accent)', borderRadius: 2,
          width: `${progress}%`, transition: 'width 0.4s ease',
        }} />
      </div>

      {/* Dish header */}
      <div style={{ padding: '20px 20px 0', display: 'flex', gap: 14, alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 20 }}>
        <div style={{ fontSize: 44 }}>{dish.emoji}</div>
        <div>
          <h3 style={{ fontFamily: 'Sora, sans-serif', fontSize: 17, fontWeight: 600, marginBottom: 2 }}>{dish.name}</h3>
          <p style={{ fontSize: 12, color: 'var(--muted)' }}>{order.restaurant?.name}</p>
        </div>
      </div>

      <div style={{ padding: '20px 20px 0' }}>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>How would you rate this dish?</p>

        {/* Star input */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {[1, 2, 3, 4, 5].map(s => (
            <span
              key={s}
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRatings(r => ({ ...r, [dish.id]: s }))}
              style={{
                fontSize: 36, cursor: 'pointer',
                color: s <= (hover || ratings[dish.id] || 0) ? 'var(--accent)' : 'var(--border2)',
                transition: 'color 0.1s, transform 0.1s',
                transform: s <= (hover || ratings[dish.id] || 0) ? 'scale(1.1)' : 'scale(1)',
              }}
            >★</span>
          ))}
        </div>

        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>Tell others about it (optional)</p>
        <textarea
          className="input-field"
          style={{ minHeight: 90, resize: 'none', marginBottom: 20 }}
          placeholder={`What did you think of ${dish.name}?`}
          value={texts[dish.id] || ''}
          onChange={e => setTexts(t => ({ ...t, [dish.id]: e.target.value }))}
        />

        {error && (
          <div style={{
            background: 'rgba(224,82,82,.1)', border: '1px solid rgba(224,82,82,.3)',
            color: 'var(--red)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 13, marginBottom: 14,
          }}>{error}</div>
        )}

        <button
          className="cta-btn"
          onClick={handleNext}
          disabled={!ratings[dish.id] || submitting}
          style={{ opacity: ratings[dish.id] ? 1 : 0.4 }}
        >
          {submitting
            ? 'Submitting...'
            : current < pendingDishes.length - 1
              ? 'Next Dish →'
              : 'Submit All Reviews'}
        </button>
      </div>
    </div>
  );
}
