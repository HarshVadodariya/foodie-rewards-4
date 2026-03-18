// src/components/Topbar.jsx
import React from 'react';
import { useLocation } from 'react-router-dom';

const titles = {
  '/':          'Dashboard',
  '/menu':      'Manage Menu',
  '/orders':    'Order History',
  '/reviews':   'Customer Reviews',
  '/customers': 'Customers',
};

export default function Topbar() {
  const { pathname } = useLocation();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <header className="topbar">
      <h1 className="topbar-title">{titles[pathname] || 'Admin'}</h1>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ fontSize: 13, color: 'var(--muted)' }}>{today}</span>
        <div style={{
          background: 'var(--accent-light)', border: '1px solid var(--accent-border)',
          color: 'var(--accent)', padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 500,
        }}>
          Admin
        </div>
      </div>
    </header>
  );
}
