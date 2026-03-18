// src/screens/CartScreen.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { restaurantAPI, orderAPI } from '../api/client';

export default function CartScreen() {
  const navigate = useNavigate();
  const { cart, restaurantId, clearCart } = useCart();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!restaurantId) { navigate('/'); return; }
    restaurantAPI.detail(restaurantId)
      .then(({ data }) => setRestaurant(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [restaurantId, navigate]);

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;
  if (!restaurant) return null;

  const orderedDishes = restaurant.dishes.filter(d => cart[d.id]);
  const subtotal = orderedDishes.reduce((s, d) => s + cart[d.id] * d.price, 0);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;
  const rewardPoints = Math.floor(total * 0.1);

  async function placeOrder() {
    setError('');
    setPlacing(true);
    try {
      const items = Object.entries(cart).map(([dishId, quantity]) => ({ dishId, quantity }));
      const { data } = await orderAPI.place(restaurantId, items);
      clearCart();
      navigate(`/orders/${data.id}/review`, { state: { justOrdered: true, order: data } });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="screen fade-up">
      <div className="topbar">
        <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
        <span className="topbar-title">Your Order</span>
        <span />
      </div>

      <div className="section-label">Order from {restaurant.name}</div>

      {/* Items */}
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ marginBottom: 12 }}>
          {orderedDishes.map((d, i) => (
            <div key={d.id} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 16px',
              borderBottom: i < orderedDishes.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{d.emoji} {d.name}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                  ×{cart[d.id]} × ₹{d.price}
                </div>
              </div>
              <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 15, fontWeight: 600, color: 'var(--accent)' }}>
                ₹{(cart[d.id] * d.price).toFixed(0)}
              </div>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="card" style={{ marginBottom: 12 }}>
          {[
            { label: 'Subtotal', value: `₹${subtotal.toFixed(0)}`, muted: false },
            { label: 'GST (5%)', value: `₹${tax.toFixed(0)}`, muted: true },
          ].map(row => (
            <div key={row.label} style={{
              display: 'flex', justifyContent: 'space-between', padding: '10px 16px',
              borderBottom: '1px solid var(--border)', color: row.muted ? 'var(--muted)' : 'var(--text)',
              fontSize: 14,
            }}>
              <span>{row.label}</span><span>{row.value}</span>
            </div>
          ))}
          <div style={{
            display: 'flex', justifyContent: 'space-between', padding: '14px 16px',
            fontFamily: 'Sora, sans-serif', fontSize: 18, fontWeight: 700,
          }}>
            <span>Total</span>
            <span style={{ color: 'var(--accent)' }}>₹{total.toFixed(0)}</span>
          </div>
        </div>

        {/* Reward info */}
        <div style={{
          background: 'rgba(232,160,69,.07)', border: '1px solid rgba(232,160,69,.2)',
          borderRadius: 'var(--radius)', padding: 14, marginBottom: 20, fontSize: 13,
          color: 'var(--accent)',
        }}>
          ⭐ Review all dishes after delivery to earn <strong>{rewardPoints} reward points</strong> at {restaurant.name}!
        </div>

        {error && (
          <div style={{
            background: 'rgba(224,82,82,.1)', border: '1px solid rgba(224,82,82,.3)',
            color: 'var(--red)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 13, marginBottom: 14,
          }}>{error}</div>
        )}

        <button className="cta-btn" onClick={placeOrder} disabled={placing}>
          {placing ? 'Placing Order...' : `Place Order • ₹${total.toFixed(0)}`}
        </button>
      </div>
    </div>
  );
}
