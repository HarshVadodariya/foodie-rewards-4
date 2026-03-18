// src/components/Navbar.js
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { itemCount } = useCart();

  const items = [
    { path: '/',        icon: '🏠', label: 'Home' },
    { path: '/orders',  icon: '📋', label: 'Orders' },
    { path: '/rewards', icon: '⭐', label: 'Rewards' },
    { path: '/cart',    icon: '🛒', label: itemCount > 0 ? `Cart (${itemCount})` : 'Cart' },
  ];

  return (
    <nav className="navbar">
      {items.map(item => (
        <button
          key={item.path}
          className={`nav-item ${pathname === item.path ? 'active' : ''}`}
          onClick={() => navigate(item.path)}
        >
          <span className="nav-icon">{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  );
}
