// src/screens/LoginScreen.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isReg, setIsReg] = useState(false);
  const [form, setForm] = useState({ name: '', email: 'demo@foodie.in', password: '123456', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isReg) {
        await register(form.name, form.email, form.password, form.phone);
      } else {
        await login(form.email, form.password);
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      justifyContent: 'center', padding: '40px 24px',
      background: 'radial-gradient(ellipse at top, #1e1206 0%, #0f0f0f 65%)',
    }}>
      <div style={{ maxWidth: 400, margin: '0 auto', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>🍽</div>
          <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: 28, fontWeight: 700 }}>FoodieRewards</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>Order. Review. Earn.</p>
        </div>

        <form onSubmit={handleSubmit}>
          {isReg && (
            <div style={{ marginBottom: 14 }}>
              <label className="form-label">Full Name</label>
              <input className="input-field" value={form.name} onChange={set('name')} placeholder="Aarav Shah" required />
            </div>
          )}
          <div style={{ marginBottom: 14 }}>
            <label className="form-label">Email</label>
            <input className="input-field" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" required />
          </div>
          {isReg && (
            <div style={{ marginBottom: 14 }}>
              <label className="form-label">Phone (optional)</label>
              <input className="input-field" type="tel" value={form.phone} onChange={set('phone')} placeholder="9876543210" />
            </div>
          )}
          <div style={{ marginBottom: 20 }}>
            <label className="form-label">Password</label>
            <input className="input-field" type="password" value={form.password} onChange={set('password')} placeholder="••••••" required minLength={6} />
          </div>

          {error && (
            <div style={{
              background: 'rgba(224,82,82,0.1)', border: '1px solid rgba(224,82,82,0.3)',
              color: 'var(--red)', padding: '10px 14px', borderRadius: 'var(--radius-sm)',
              fontSize: 13, marginBottom: 14,
            }}>{error}</div>
          )}

          <button className="cta-btn" type="submit" disabled={loading}>
            {loading ? '...' : isReg ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 18, fontSize: 13, color: 'var(--muted)' }}>
          {isReg ? 'Already have an account? ' : 'New here? '}
          <span
            style={{ color: 'var(--accent)', cursor: 'pointer' }}
            onClick={() => { setIsReg(!isReg); setError(''); }}
          >
            {isReg ? 'Sign In' : 'Create Account'}
          </span>
        </div>
      </div>
    </div>
  );
}
