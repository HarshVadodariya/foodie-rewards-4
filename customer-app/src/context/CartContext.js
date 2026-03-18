// src/context/CartContext.js
import React, { createContext, useContext, useState, useCallback } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState({}); // { dishId: quantity }
  const [restaurantId, setRestaurantId] = useState(null);

  const addItem = useCallback((dish, restId) => {
    if (restaurantId && restaurantId !== restId) {
      // New restaurant — clear cart
      setCart({ [dish.id]: 1 });
      setRestaurantId(restId);
      return;
    }
    setRestaurantId(restId);
    setCart(prev => ({ ...prev, [dish.id]: (prev[dish.id] || 0) + 1 }));
  }, [restaurantId]);

  const removeItem = useCallback((dishId) => {
    setCart(prev => {
      const next = { ...prev };
      if (next[dishId] > 1) next[dishId]--;
      else delete next[dishId];
      if (Object.keys(next).length === 0) setRestaurantId(null);
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart({});
    setRestaurantId(null);
  }, []);

  const itemCount = Object.values(cart).reduce((a, b) => a + b, 0);

  return (
    <CartContext.Provider value={{ cart, restaurantId, addItem, removeItem, clearCart, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
