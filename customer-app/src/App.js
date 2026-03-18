// src/App.js
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import HomeScreen from './screens/HomeScreen';
import MenuScreen from './screens/MenuScreen';
import CartScreen from './screens/CartScreen';
import OrdersScreen from './screens/OrdersScreen';
import ReviewScreen from './screens/ReviewScreen';
import RewardsScreen from './screens/RewardsScreen';
import RedeemScreen from './screens/RedeemScreen';
import Navbar from './components/Navbar';

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/restaurant/:id" element={<MenuScreen />} />
        <Route path="/cart" element={<CartScreen />} />
        <Route path="/orders" element={<OrdersScreen />} />
        <Route path="/orders/:id/review" element={<ReviewScreen />} />
        <Route path="/rewards" element={<RewardsScreen />} />
        <Route path="/rewards/:restaurantId/redeem" element={<RedeemScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Navbar />
    </>
  );
}
