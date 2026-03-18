// src/api/client.js
import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
const MOCK = process.env.REACT_APP_MOCK_API === 'true';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Auto-login as demo user and cache the token
let tokenPromise = null;

async function getToken() {
  const cached = localStorage.getItem('accessToken');
  if (cached) return cached;

  if (!tokenPromise) {
    tokenPromise = axios
      .post(`${BASE_URL}/auth/login`, { email: 'demo@foodie.in', password: '123456' })
      .then(({ data }) => {
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        tokenPromise = null;
        return data.accessToken;
      })
      .catch(() => { tokenPromise = null; return null; });
  }
  return tokenPromise;
}

// Attach token to every request
api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        localStorage.removeItem('accessToken');
        const token = await getToken();
        if (token) {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        }
      } catch { /* silently fail */ }
    }
    return Promise.reject(err);
  }
);

const realAuthAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (name, email, password, phone) => api.post('/auth/register', { name, email, password, phone }),
  me: () => api.get('/auth/me'),
};

const realRestaurantAPI = {
  list: () => api.get('/restaurants'),
  detail: (id) => api.get(`/restaurants/${id}`),
  rewardsSummary: (id) => api.get(`/restaurants/${id}/rewards-summary`),
};

const realOrderAPI = {
  place: (restaurantId, items) => api.post('/orders', { restaurantId, items }),
  myOrders: (status) => api.get('/orders', { params: status ? { status } : {} }),
  detail: (id) => api.get(`/orders/${id}`),
};

const realReviewAPI = {
  submit: (orderId, reviews) => api.post('/reviews', { orderId, reviews }),
  forDish: (dishId) => api.get(`/reviews/dish/${dishId}`),
};

const realRewardAPI = {
  my: () => api.get('/rewards/my'),
  redeem: (redeemItemId) => api.post('/rewards/redeem', { redeemItemId }),
};

const MOCK_STORE_KEY = 'foodieMockStore';
const MOCK_USER = { id: 'guest', name: 'Guest User', email: 'demo@foodie.in' };

function seedMockStore() {
  const restaurants = [
    {
      id: 'rest-1',
      name: 'Spice Avenue',
      emoji: '🍛',
      cuisine: 'North Indian • Mughlai',
      rating: 4.6,
      deliveryMin: 25,
      deliveryMax: 35,
      minOrder: 199,
    },
    {
      id: 'rest-2',
      name: 'Pasta & Co.',
      emoji: '🍝',
      cuisine: 'Italian • Continental',
      rating: 4.4,
      deliveryMin: 30,
      deliveryMax: 40,
      minOrder: 249,
    },
  ];

  const dishes = {
    'rest-1': [
      {
        id: 'dish-1',
        name: 'Butter Chicken',
        emoji: '🍗',
        description: 'Creamy tomato gravy, kasoori methi, butter',
        price: 320,
        category: 'Main',
        avgRating: 4.7,
        reviews: [
          { rating: 5, text: 'Rich and flavorful!', user: { name: 'Aisha' } },
          { rating: 4, text: 'Great with naan.', user: { name: 'Rohan' } },
        ],
      },
      {
        id: 'dish-2',
        name: 'Garlic Naan',
        emoji: '🫓',
        description: 'Soft naan brushed with garlic butter',
        price: 80,
        category: 'Bread',
        avgRating: 4.5,
        reviews: [{ rating: 5, text: 'Perfectly fluffy!', user: { name: 'Priya' } }],
      },
      {
        id: 'dish-3',
        name: 'Gulab Jamun',
        emoji: '🍮',
        description: 'Warm, syrupy and indulgent',
        price: 110,
        category: 'Dessert',
        avgRating: 4.3,
        reviews: [],
      },
    ],
    'rest-2': [
      {
        id: 'dish-4',
        name: 'Truffle Alfredo',
        emoji: '🍝',
        description: 'Creamy parmesan sauce with truffle oil',
        price: 360,
        category: 'Main',
        avgRating: 4.6,
        reviews: [{ rating: 5, text: 'So creamy!', user: { name: 'Neha' } }],
      },
      {
        id: 'dish-5',
        name: 'Bruschetta',
        emoji: '🥖',
        description: 'Toasted bread, tomatoes, basil',
        price: 180,
        category: 'Starter',
        avgRating: 4.2,
        reviews: [],
      },
    ],
  };

  const redeemItems = {
    'rest-1': [
      { id: 'reward-1', name: 'Free Dessert', emoji: '🍨', pointsNeeded: 120 },
      { id: 'reward-2', name: '₹100 Off', emoji: '💸', pointsNeeded: 200 },
    ],
    'rest-2': [
      { id: 'reward-3', name: 'Free Drink', emoji: '🥤', pointsNeeded: 90 },
    ],
  };

  const orders = [
    {
      id: 'order-1',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      restaurant: restaurants[0],
      userId: 'cust-1',
      items: [
        { dishId: 'dish-1', quantity: 1, dish: dishes['rest-1'][0] },
        { dishId: 'dish-2', quantity: 2, dish: dishes['rest-1'][1] },
      ],
      total: 320 + 2 * 80,
      reviewedDishIds: ['dish-2'],
      pendingReviews: 1,
      status: 'DELIVERED',
    },
    {
      id: 'order-2',
      createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      restaurant: restaurants[1],
      userId: 'cust-2',
      items: [
        { dishId: 'dish-4', quantity: 1, dish: dishes['rest-2'][0] },
      ],
      total: 360,
      reviewedDishIds: ['dish-4'],
      pendingReviews: 0,
      status: 'DELIVERED',
    },
  ];

  const pointsByRestaurant = {
    'rest-1': 140,
    'rest-2': 60,
  };

  const rewardHistory = [
    {
      id: 'hist-1',
      type: 'EARNED',
      points: 40,
      description: 'Reviewed Butter Chicken',
      restaurant: restaurants[0],
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: 'hist-2',
      type: 'REDEEMED',
      points: 90,
      description: 'Redeemed Free Drink',
      restaurant: restaurants[1],
      createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
    },
  ];

  return { restaurants, dishes, redeemItems, orders, pointsByRestaurant, rewardHistory };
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
  return new Promise((resolve) => setTimeout(() => resolve({ data }), 120));
}

function nextId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

const mockAuthAPI = {
  login: async () => mockDelay({ accessToken: 'mock-token', refreshToken: 'mock-refresh' }),
  register: async () => mockDelay({ ok: true }),
  me: async () => mockDelay(MOCK_USER),
};

const mockRestaurantAPI = {
  list: async () => {
    const store = getMockStore();
    return mockDelay(store.restaurants);
  },
  detail: async (id) => {
    const store = getMockStore();
    const restaurant = store.restaurants.find(r => r.id === id);
    if (!restaurant) return mockDelay(null);
    return mockDelay({ ...restaurant, dishes: store.dishes[id] || [] });
  },
  rewardsSummary: async (id) => {
    const store = getMockStore();
    const restaurant = store.restaurants.find(r => r.id === id);
    return mockDelay({
      restaurant,
      points: store.pointsByRestaurant[id] || 0,
      redeemItems: store.redeemItems[id] || [],
    });
  },
};

const mockOrderAPI = {
  place: async (restaurantId, items) => {
    const store = getMockStore();
    const restaurant = store.restaurants.find(r => r.id === restaurantId);
    const dishes = store.dishes[restaurantId] || [];
    const orderItems = items.map(i => {
      const dish = dishes.find(d => d.id === i.dishId);
      return { dishId: i.dishId, quantity: i.quantity, dish };
    });
    const total = orderItems.reduce((s, i) => s + i.quantity * (i.dish?.price || 0), 0);
    const order = {
      id: nextId('order'),
      createdAt: new Date().toISOString(),
      restaurant,
      items: orderItems,
      total,
      reviewedDishIds: [],
      pendingReviews: orderItems.length,
    };
    store.orders = [order, ...store.orders];
    setMockStore(store);
    return mockDelay(order);
  },
  myOrders: async () => {
    const store = getMockStore();
    return mockDelay(store.orders);
  },
  detail: async (id) => {
    const store = getMockStore();
    const order = store.orders.find(o => o.id === id);
    return mockDelay(order || null);
  },
};

const mockReviewAPI = {
  submit: async (orderId, reviews) => {
    const store = getMockStore();
    const order = store.orders.find(o => o.id === orderId);
    if (!order) return mockDelay({ pointsEarned: 0 });
    const reviewed = new Set(order.reviewedDishIds || []);
    reviews.forEach(r => reviewed.add(r.dishId));
    order.reviewedDishIds = Array.from(reviewed);
    order.pendingReviews = Math.max(0, order.items.length - order.reviewedDishIds.length);

    const restaurantId = order.restaurant.id;
    const dishList = store.dishes[restaurantId] || [];
    reviews.forEach(r => {
      const dish = dishList.find(d => d.id === r.dishId);
      if (!dish) return;
      dish.reviews = dish.reviews || [];
      dish.reviews.unshift({ rating: r.rating, text: r.text, user: { name: MOCK_USER.name } });
      const avg = dish.reviews.reduce((s, rr) => s + rr.rating, 0) / dish.reviews.length;
      dish.avgRating = Number(avg.toFixed(1));
    });

    const pointsEarned = Math.floor(order.total * 0.1);
    store.pointsByRestaurant[restaurantId] = (store.pointsByRestaurant[restaurantId] || 0) + pointsEarned;
    store.rewardHistory.unshift({
      id: nextId('hist'),
      type: 'EARNED',
      points: pointsEarned,
      description: `Reviewed order ${order.id}`,
      restaurant: order.restaurant,
      createdAt: new Date().toISOString(),
    });

    setMockStore(store);
    return mockDelay({ pointsEarned });
  },
  forDish: async (dishId) => {
    const store = getMockStore();
    const dish = Object.values(store.dishes).flat().find(d => d.id === dishId);
    return mockDelay(dish?.reviews || []);
  },
};

const mockRewardAPI = {
  my: async () => {
    const store = getMockStore();
    const summary = store.restaurants.map(r => ({
      restaurant: r,
      points: store.pointsByRestaurant[r.id] || 0,
    }));
    return mockDelay({ summary, history: store.rewardHistory });
  },
  redeem: async (redeemItemId) => {
    const store = getMockStore();
    const allItems = Object.values(store.redeemItems).flat();
    const item = allItems.find(i => i.id === redeemItemId);
    if (!item) return mockDelay({ remainingPoints: 0 });
    const restaurantId = Object.keys(store.redeemItems).find(k => store.redeemItems[k].some(i => i.id === redeemItemId));
    const current = store.pointsByRestaurant[restaurantId] || 0;
    if (current < item.pointsNeeded) return mockDelay({ remainingPoints: current });
    store.pointsByRestaurant[restaurantId] = current - item.pointsNeeded;
    store.rewardHistory.unshift({
      id: nextId('hist'),
      type: 'REDEEMED',
      points: item.pointsNeeded,
      description: `Redeemed ${item.name}`,
      restaurant: store.restaurants.find(r => r.id === restaurantId),
      createdAt: new Date().toISOString(),
    });
    setMockStore(store);
    return mockDelay({ remainingPoints: store.pointsByRestaurant[restaurantId] });
  },
};

export const authAPI = MOCK ? mockAuthAPI : realAuthAPI;
export const restaurantAPI = MOCK ? mockRestaurantAPI : realRestaurantAPI;
export const orderAPI = MOCK ? mockOrderAPI : realOrderAPI;
export const reviewAPI = MOCK ? mockReviewAPI : realReviewAPI;
export const rewardAPI = MOCK ? mockRewardAPI : realRewardAPI;

export default api;
