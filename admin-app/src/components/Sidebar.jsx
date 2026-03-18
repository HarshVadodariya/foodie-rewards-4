// src/components/Sidebar.jsx
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const links = [
  { path: '/',          icon: '📊', label: 'Dashboard' },
  { path: '/menu',      icon: '🍽',  label: 'Manage Menu' },
  { path: '/orders',    icon: '📋', label: 'Order History' },
  { path: '/reviews',   icon: '⭐', label: 'Reviews' },
  { path: '/customers', icon: '👥', label: 'Customers' },
];

export default function Sidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div style={{ fontSize: 28, marginBottom: 8 }}>🍽</div>
        <h2>FoodieRewards</h2>
        <p>Admin Console</p>
      </div>

      <nav className="sidebar-nav">
        {links.map(l => (
          <button
            key={l.path}
            className={`nav-link ${pathname === l.path ? 'active' : ''}`}
            onClick={() => navigate(l.path)}
          >
            <span className="nav-icon">{l.icon}</span>
            {l.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
