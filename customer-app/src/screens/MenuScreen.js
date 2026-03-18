// src/screens/MenuScreen.js
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { restaurantAPI } from '../api/client';
import { useCart } from '../context/CartContext';

function Stars({ rating }) {
  if (!rating) return <span style={{ fontSize: 11, color: 'var(--muted)' }}>No reviews yet</span>;
  return (
    <span className="stars stars-sm">
      {'★'.repeat(Math.round(rating))}{'☆'.repeat(5 - Math.round(rating))}
      <span style={{ fontFamily: 'DM Sans', marginLeft: 4, color: 'var(--muted)', fontSize: 11 }}>{rating}</span>
    </span>
  );
}

export default function MenuScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { cart, addItem, removeItem, restaurantId, itemCount } = useCart();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedReviews, setExpandedReviews] = useState({});
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    restaurantAPI.detail(id)
      .then(({ data }) => {
        setRestaurant(data);
        const cats = ['All', ...new Set(data.dishes.map(d => d.category))];
        setCategories(cats);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;
  if (!restaurant) return <div style={{ padding: 20, color: 'var(--muted)' }}>Restaurant not found.</div>;

  const dishes = activeCategory === 'All'
    ? restaurant.dishes
    : restaurant.dishes.filter(d => d.category === activeCategory);

  const cartTotal = restaurant.dishes.reduce((s, d) => s + (cart[d.id] || 0) * d.price, 0);

  const toggleReviews = (dishId) =>
    setExpandedReviews(prev => ({ ...prev, [dishId]: !prev[dishId] }));

  return (
    <div className="screen fade-up">
      <div className="topbar">
        <button className="back-btn" onClick={() => navigate('/')}>← Back</button>
        <span className="topbar-title">{restaurant.name}</span>
        <span style={{ fontSize: 13, color: 'var(--accent)' }}>★ 4.5</span>
      </div>

      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: 8, padding: '12px 16px', overflowX: 'auto', scrollbarWidth: 'none' }}>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            style={{
              flexShrink: 0, padding: '6px 16px', borderRadius: 20, fontSize: 13,
              background: activeCategory === cat ? 'rgba(232,160,69,.15)' : 'var(--bg3)',
              border: activeCategory === cat ? '1px solid rgba(232,160,69,.4)' : '1px solid var(--border2)',
              color: activeCategory === cat ? 'var(--accent)' : 'var(--muted)',
              fontWeight: activeCategory === cat ? 500 : 400,
              transition: 'all 0.15s',
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Dish Cards */}
      <div style={{ padding: '0 16px' }}>
        {dishes.map(dish => (
          <div key={dish.id} className="card" style={{ marginBottom: 12 }}>
            {/* Dish header */}
            <div style={{ padding: 14 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 10, background: 'var(--bg3)',
                  border: '1px solid var(--border2)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 32, flexShrink: 0,
                }}>
                  {dish.emoji}
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontFamily: 'Sora, sans-serif', fontSize: 15, fontWeight: 600, marginBottom: 3 }}>{dish.name}</h3>
                  <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6, lineHeight: 1.4 }}>{dish.description}</p>
                  <Stars rating={dish.avgRating} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                <span style={{ fontSize: 17, fontWeight: 700, fontFamily: 'Sora, sans-serif', color: 'var(--accent)' }}>
                  ₹{dish.price}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {(cart[dish.id] || 0) > 0 && (
                    <>
                      <button
                        onClick={() => removeItem(dish.id)}
                        style={{
                          width: 30, height: 30, borderRadius: '50%', background: 'var(--bg3)',
                          border: '1px solid var(--border2)', color: 'var(--text)',
                          fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >−</button>
                      <span style={{ fontSize: 15, fontWeight: 600, minWidth: 20, textAlign: 'center' }}>
                        {cart[dish.id]}
                      </span>
                    </>
                  )}
                  <button
                    onClick={() => addItem(dish, restaurant.id)}
                    style={{
                      width: 30, height: 30, borderRadius: '50%', fontSize: 18,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: (cart[dish.id] || 0) > 0 ? 'var(--bg3)' : 'rgba(232,160,69,.15)',
                      border: (cart[dish.id] || 0) > 0 ? '1px solid var(--border2)' : '1px solid rgba(232,160,69,.4)',
                      color: (cart[dish.id] || 0) > 0 ? 'var(--text)' : 'var(--accent)',
                    }}
                  >+</button>
                </div>
              </div>
            </div>

            {/* Reviews section */}
            {dish.reviews && dish.reviews.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border)', padding: '10px 14px', background: 'rgba(0,0,0,0.15)' }}>
                <div style={{ fontSize: 10, letterSpacing: 1.5, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                  Reviews
                </div>
                {(expandedReviews[dish.id] ? dish.reviews : dish.reviews.slice(0, 1)).map((r, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, marginBottom: i < dish.reviews.length - 1 ? 10 : 0 }}>
                    <div style={{
                      width: 30, height: 30, borderRadius: '50%', background: 'var(--bg3)',
                      border: '1px solid var(--border2)', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontSize: 11, fontWeight: 600,
                      color: 'var(--muted)', flexShrink: 0,
                    }}>
                      {r.user.name.split(' ').map(w => w[0]).join('')}
                    </div>
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 2 }}>
                        <span className="stars stars-sm">{'★'.repeat(r.rating)}</span>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{r.user.name}</span>
                      </div>
                      {r.text && <p style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.4 }}>"{r.text}"</p>}
                    </div>
                  </div>
                ))}
                {dish.reviews.length > 1 && (
                  <button
                    onClick={() => toggleReviews(dish.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: 12, marginTop: 6, padding: 0 }}
                  >
                    {expandedReviews[dish.id]
                      ? 'Show less ▲'
                      : `+${dish.reviews.length - 1} more review${dish.reviews.length > 2 ? 's' : ''} ▼`}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Cart bar */}
      {itemCount > 0 && restaurantId === restaurant.id && (
        <div style={{
          position: 'fixed', bottom: 'var(--nav-h)', left: 0, right: 0,
          background: 'var(--bg2)', borderTop: '1px solid var(--border)',
          padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          zIndex: 40,
        }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{itemCount} item{itemCount > 1 ? 's' : ''}</div>
            <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 18, fontWeight: 700, color: 'var(--accent)' }}>
              ₹{cartTotal.toFixed(0)}
            </div>
          </div>
          <button
            style={{
              background: 'var(--accent)', color: '#1a0f00', padding: '10px 22px',
              borderRadius: 'var(--radius-sm)', fontSize: 14, fontWeight: 600, fontFamily: 'Sora, sans-serif',
            }}
            onClick={() => navigate('/cart')}
          >
            View Cart →
          </button>
        </div>
      )}
    </div>
  );
}
