// src/api/client.js
import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || '/api';
const MOCK = import.meta.env.VITE_MOCK_API === 'true';

const api = axios.create({ baseURL: BASE });

// Auto-login as admin and cache token
let tokenPromise = null;

async function getAdminToken() {
  const cached = localStorage.getItem('adminToken');
  if (cached) return cached;

  if (!tokenPromise) {
    tokenPromise = axios
      .post(`${BASE}/auth/admin/login`, { email: 'admin@foodierewards.in', password: 'admin123' })
      .then(({ data }) => {
        localStorage.setItem('adminToken', data.accessToken);
        tokenPromise = null;
        return data.accessToken;
      })
      .catch(() => { tokenPromise = null; return null; });
  }
  return tokenPromise;
}

api.interceptors.request.use(async (cfg) => {
  const token = await getAdminToken();
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  async err => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      localStorage.removeItem('adminToken');
      const token = await getAdminToken();
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
    }
    return Promise.reject(err);
  }
);

const realAdminAPI = {
  login: (email, password) => api.post('/auth/admin/login', { email, password }),
  dashboard: () => api.get('/admin/dashboard'),

  // Restaurants
  restaurants: () => api.get('/admin/restaurants'),
  createRestaurant: (data) => api.post('/admin/restaurants', data),
  updateRestaurant: (id, data) => api.patch(`/admin/restaurants/${id}`, data),

  // Dishes
  dishes: (restaurantId) => api.get(`/admin/restaurants/${restaurantId}/dishes`),
  createDish: (restaurantId, data) => api.post(`/admin/restaurants/${restaurantId}/dishes`, data),
  updateDish: (id, data) => api.patch(`/admin/dishes/${id}`, data),
  deleteDish: (id) => api.delete(`/admin/dishes/${id}`),

  // Redeem items
  redeemItems: (restaurantId) => api.get(`/admin/restaurants/${restaurantId}/redeem-items`),
  createRedeemItem: (restaurantId, data) => api.post(`/admin/restaurants/${restaurantId}/redeem-items`, data),
  updateRedeemItem: (id, data) => api.patch(`/admin/redeem-items/${id}`, data),
  deleteRedeemItem: (id) => api.delete(`/admin/redeem-items/${id}`),

  // Orders & Reviews
  orders: (params) => api.get('/admin/orders', { params }),
  reviews: (params) => api.get('/admin/reviews', { params }),
  customers: () => api.get('/admin/customers'),
};

const MOCK_STORE_KEY = 'foodieMockStore';

function seedMockStore() {
  const seedRestaurants = [
    {
      id: 'rest-1',
      name: 'Foodie Plaza',
      emoji: '🍴',
      address: 'Downtown',
      cuisine: 'North Indian • Mughlai',
      rating: 4.6,
      deliveryMin: 25,
      deliveryMax: 35,
      minOrder: 199,
      isActive: true,
    },
    {
      id: 'rest-2',
      name: 'Spice Hub',
      emoji: '🌶️',
      address: 'City Center',
      cuisine: 'Italian • Continental',
      rating: 4.4,
      deliveryMin: 30,
      deliveryMax: 40,
      minOrder: 249,
      isActive: true,
    },
  ];
  const seedDishes = {
    'rest-1': [
      {
        id: 'dish-1',
        restaurantId: 'rest-1',
        emoji: '🍗',
        name: 'Butter Chicken',
        description: 'Rich tomato gravy',
        price: 320,
        category: 'Main',
        isAvailable: true,
        avgRating: 4.7,
        reviews: [
          { rating: 5, text: 'Rich and flavorful!', user: { name: 'Aisha Khan' } },
          { rating: 4, text: 'Great with naan.', user: { name: 'Rohan Mehta' } },
        ],
      },
      {
        id: 'dish-2',
        restaurantId: 'rest-1',
        emoji: '🫓',
        name: 'Garlic Naan',
        description: 'Soft & buttery',
        price: 80,
        category: 'Bread',
        isAvailable: true,
        avgRating: 4.5,
        reviews: [{ rating: 5, text: 'Perfectly fluffy!', user: { name: 'Priya' } }],
      },
    ],
    'rest-2': [
      {
        id: 'dish-3',
        restaurantId: 'rest-2',
        emoji: '🍝',
        name: 'Pasta Alfredo',
        description: 'Creamy parmesan',
        price: 280,
        category: 'Main',
        isAvailable: true,
        avgRating: 4.6,
        reviews: [{ rating: 5, text: 'So creamy!', user: { name: 'Neha' } }],
      },
    ],
  };
  const seedOrders = [
    {
      id: 'order-1',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      pendingReviews: 1,
      status: 'DELIVERED',
      reviewedDishIds: ['dish-2'],
      userId: 'cust-1',
      items: [
        { dishId: 'dish-1', quantity: 2 },
        { dishId: 'dish-2', quantity: 1 },
      ],
    },
    {
      id: 'order-2',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      pendingReviews: 0,
      status: 'DELIVERED',
      reviewedDishIds: ['dish-3'],
      userId: 'cust-2',
      items: [
        { dishId: 'dish-3', quantity: 3 },
      ],
    },
  ];
  return {
    restaurants: seedRestaurants,
    dishes: seedDishes,
    redeemItems: {
      'rest-1': [{ id: 'reward-1', emoji: '🎁', name: 'Free Dessert', pointsNeeded: 120, isActive: true }],
      'rest-2': [{ id: 'reward-2', emoji: '🥤', name: 'Free Drink', pointsNeeded: 90, isActive: true }],
    },
    customers: [
      { id: 'cust-1', name: 'Aisha Khan', email: 'aisha@example.com', phone: '+91 90000 11111', ordersCount: 3, totalSpent: 1250 },
      { id: 'cust-2', name: 'Rohan Mehta', email: 'rohan@example.com', phone: '+91 90000 22222', ordersCount: 2, totalSpent: 860 },
    ],
    orders: seedOrders,
    reviews: [
      {
        id: 'rev-1',
        rating: 5,
        text: 'Absolutely delicious!',
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        user: { name: 'Aisha Khan', email: 'aisha@example.com' },
        dish: { id: 'dish-1', name: 'Butter Chicken', emoji: '🍗', restaurant: { id: 'rest-1', name: 'Foodie Plaza' } },
      },
      {
        id: 'rev-2',
        rating: 4,
        text: 'Tasty and fresh.',
        createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
        user: { name: 'Rohan Mehta', email: 'rohan@example.com' },
        dish: { id: 'dish-3', name: 'Pasta Alfredo', emoji: '🍝', restaurant: { id: 'rest-2', name: 'Spice Hub' } },
      },
    ],
    pointsByRestaurant: { 'rest-1': 140, 'rest-2': 60 },
    rewardHistory: [
      {
        id: 'hist-1',
        type: 'EARNED',
        points: 40,
        description: 'Reviewed Butter Chicken',
        restaurant: { id: 'rest-1', name: 'Foodie Plaza', emoji: '🍴' },
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
      {
        id: 'hist-2',
        type: 'REDEEMED',
        points: 90,
        description: 'Redeemed Free Drink',
        restaurant: { id: 'rest-2', name: 'Spice Hub', emoji: '🌶️' },
        createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
      },
    ],
  };
}

function getMockStore() {
  const raw = localStorage.getItem(MOCK_STORE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (
      parsed?.pointsByRestaurant
      && parsed?.rewardHistory
      && Array.isArray(parsed?.restaurants)
      && parsed.restaurants.length > 0
      && parsed?.dishes
    ) {
      return parsed;
    }
  }
  const store = seedMockStore();
  localStorage.setItem(MOCK_STORE_KEY, JSON.stringify(store));
  return store;
}

function setMockStore(store) {
  localStorage.setItem(MOCK_STORE_KEY, JSON.stringify(store));
}

function mockDelay(data) {
  return new Promise((resolve) => setTimeout(() => resolve({ data }), 150));
}

function nextId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

const mockAdminAPI = {
  login: async () => mockDelay({ accessToken: 'mock-token' }),
  dashboard: async () => {
    const store = getMockStore();
    const orders = store.orders || [];
    const totalOrders = orders.length;
    const pendingReview = orders.reduce((s, o) => s + (o.pendingReviews || 0), 0);
    const completedOrders = orders.filter(o => (o.pendingReviews || 0) === 0).length;

    const ordersPerDay = Array.from({ length: 7 }).map((_, i) => {
      const day = new Date(Date.now() - (6 - i) * 86400000);
      const label = day.toLocaleDateString('en-IN', { weekday: 'short' });
      const count = orders.filter(o => {
        const d = new Date(o.createdAt);
        return d.toDateString() === day.toDateString();
      }).length;
      return { day: label, orders: count };
    });

    const dishCounts = {};
    orders.forEach(o => {
      (o.items || []).forEach(i => {
        dishCounts[i.dishId] = (dishCounts[i.dishId] || 0) + (i.quantity || 1);
      });
    });

    const allDishes = Object.values(store.dishes || {}).flat();
    const topDishes = (allDishes.length ? allDishes : [{ id: 'dish-fallback', name: 'Sample Dish', emoji: '🍽', restaurantId: 'rest-1' }])
      .map(d => ({
        ...d,
        totalOrdered: Math.max(1, dishCounts[d.id] || 0),
        restaurant: store.restaurants.find(r => r.id === d.restaurantId),
      }))
      .sort((a, b) => b.totalOrdered - a.totalOrdered)
      .slice(0, 5);

    const reviewed = totalOrders - orders.filter(o => (o.pendingReviews || 0) > 0).length;

    return mockDelay({
      stats: {
        totalOrders,
        pendingReview,
        completedOrders,
        totalCustomers: store.customers.length,
      },
      ordersPerDay,
      reviewStatus: { reviewed, pending: totalOrders - reviewed },
      topDishes,
    });
  },

  // Restaurants
  restaurants: async () => {
    const store = getMockStore();
    return mockDelay(store.restaurants);
  },
  createRestaurant: async (data) => {
    const store = getMockStore();
    const created = { id: nextId('rest'), isActive: true, ...data };
    store.restaurants.push(created);
    store.dishes[created.id] = [];
    store.redeemItems[created.id] = [];
    setMockStore(store);
    return mockDelay(created);
  },
  updateRestaurant: async (id, data) => {
    const store = getMockStore();
    store.restaurants = store.restaurants.map(r => r.id === id ? { ...r, ...data } : r);
    setMockStore(store);
    return mockDelay(store.restaurants.find(r => r.id === id));
  },

  // Dishes
  dishes: async (restaurantId) => {
    const store = getMockStore();
    return mockDelay(store.dishes[restaurantId] || []);
  },
  createDish: async (restaurantId, data) => {
    const store = getMockStore();
    const list = store.dishes[restaurantId] || [];
    const created = {
      id: nextId('dish'),
      restaurantId,
      emoji: data.emoji || '🍽',
      name: data.name,
      description: data.description || '',
      price: Number(data.price),
      category: data.category || 'Main',
      isAvailable: data.isAvailable !== false,
    };
    list.push(created);
    store.dishes[restaurantId] = list;
    setMockStore(store);
    return mockDelay(created);
  },
  updateDish: async (id, data) => {
    const store = getMockStore();
    Object.keys(store.dishes).forEach((rid) => {
      store.dishes[rid] = store.dishes[rid].map(d => d.id === id ? { ...d, ...data, price: Number(data.price ?? d.price) } : d);
    });
    setMockStore(store);
    const updated = Object.values(store.dishes).flat().find(d => d.id === id);
    return mockDelay(updated);
  },
  deleteDish: async (id) => {
    const store = getMockStore();
    Object.keys(store.dishes).forEach((rid) => {
      store.dishes[rid] = store.dishes[rid].filter(d => d.id !== id);
    });
    setMockStore(store);
    return mockDelay({ ok: true });
  },

  // Redeem items
  redeemItems: async (restaurantId) => {
    const store = getMockStore();
    return mockDelay(store.redeemItems[restaurantId] || []);
  },
  createRedeemItem: async (restaurantId, data) => {
    const store = getMockStore();
    const list = store.redeemItems[restaurantId] || [];
    const created = {
      id: nextId('reward'),
      restaurantId,
      emoji: data.emoji || '🎁',
      name: data.name,
      pointsNeeded: Number(data.pointsNeeded),
      isActive: true,
    };
    list.push(created);
    store.redeemItems[restaurantId] = list;
    setMockStore(store);
    return mockDelay(created);
  },
  updateRedeemItem: async (id, data) => {
    const store = getMockStore();
    Object.keys(store.redeemItems).forEach((rid) => {
      store.redeemItems[rid] = store.redeemItems[rid].map(r => r.id === id ? { ...r, ...data, pointsNeeded: Number(data.pointsNeeded ?? r.pointsNeeded) } : r);
    });
    setMockStore(store);
    const updated = Object.values(store.redeemItems).flat().find(r => r.id === id);
    return mockDelay(updated);
  },
  deleteRedeemItem: async (id) => {
    const store = getMockStore();
    Object.keys(store.redeemItems).forEach((rid) => {
      store.redeemItems[rid] = store.redeemItems[rid].filter(r => r.id !== id);
    });
    setMockStore(store);
    return mockDelay({ ok: true });
  },

  // Orders & Reviews
  orders: async (params = {}) => {
    const store = getMockStore();
    const list = (store.orders || []).map(o => {
      if (o.restaurant && o.user && o.items?.[0]?.dish) return o;
      const restaurantId = (o.items || [])[0]?.dishId
        ? Object.keys(store.dishes).find(rid => (store.dishes[rid] || []).some(d => d.id === o.items[0].dishId))
        : null;
      const restaurant = store.restaurants.find(r => r.id === restaurantId) || store.restaurants[0];
      const user = o.user
        || store.customers.find(c => c.id === o.userId)
        || store.customers[0]
        || { name: 'Guest', email: 'guest@foodie.local' };
      const items = (o.items || []).map(i => {
        const dish = Object.values(store.dishes).flat().find(d => d.id === i.dishId) || i.dish;
        return { ...i, dish };
      });
      const total = items.reduce((s, i) => s + (i.quantity || 0) * (i.dish?.price || 0), 0);
      return { ...o, restaurant, user, items, total };
    });

    const filtered = list.filter(o => {
      if (params.restaurantId && o.restaurant?.id !== params.restaurantId) return false;
      if (params.status && o.status !== params.status) return false;
      return true;
    });

    const page = Number(params.page || 1);
    const limit = Number(params.limit || 15);
    const start = (page - 1) * limit;
    const paged = filtered.slice(start, start + limit);

    return mockDelay({
      orders: paged,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
    });
  },
  reviews: async (params = {}) => {
    const store = getMockStore();
    const list = store.reviews || [];
    const filtered = list.filter(r => {
      if (params.restaurantId && r.dish?.restaurant?.id !== params.restaurantId) return false;
      if (params.rating && String(r.rating) !== String(params.rating)) return false;
      return true;
    });
    const page = Number(params.page || 1);
    const limit = Number(params.limit || 15);
    const start = (page - 1) * limit;
    const paged = filtered.slice(start, start + limit);
    return mockDelay({
      reviews: paged,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
    });
  },
  customers: async () => {
    const store = getMockStore();
    return mockDelay(store.customers);
  },
};

export const adminAPI = MOCK ? mockAdminAPI : realAdminAPI;

export default api;
