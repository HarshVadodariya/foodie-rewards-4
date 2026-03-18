// src/context/AuthContext.js
// Auth is disabled — all users are treated as the seeded demo user
import React, { createContext, useContext } from 'react';

const AuthContext = createContext(null);

// Hardcoded guest that matches the seeded demo user in the DB
const GUEST_USER = {
  id: 'guest',
  name: 'Guest',
  email: 'demo@foodie.in',
};

export function AuthProvider({ children }) {
  return (
    <AuthContext.Provider value={{ user: GUEST_USER, loading: false }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
