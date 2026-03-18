// src/App.jsx
import React, { createContext, useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import DashboardPage from './pages/DashboardPage';
import MenuPage from './pages/MenuPage';
import OrdersPage from './pages/OrdersPage';
import ReviewsPage from './pages/ReviewsPage';
import CustomersPage from './pages/CustomersPage';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';

// Stub context so Sidebar doesn't break
const AdminAuthContext = createContext({ admin: { email: 'admin@foodierewards.in' } });
export const useAdminAuth = () => useContext(AdminAuthContext);

export default function App() {
  return (
    <Routes>
      <Route
        path="/customer/*"
        element={(
          <iframe
            title="Customer App"
            src="/customer"
            style={{ width: '100%', height: '100vh', border: 'none' }}
          />
        )}
      />
      <Route
        path="*"
        element={(
          <div className="admin-layout">
            <Sidebar />
            <div className="main-area">
              <Topbar />
              <main className="main-content">
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/menu" element={<MenuPage />} />
                  <Route path="/orders" element={<OrdersPage />} />
                  <Route path="/reviews" element={<ReviewsPage />} />
                  <Route path="/customers" element={<CustomersPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </div>
        )}
      />
    </Routes>
  );
}
