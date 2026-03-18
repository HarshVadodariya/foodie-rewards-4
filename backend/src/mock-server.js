// backend/src/mock-server.js
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 4000;

app.set('etag', false);
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

const nowIso = () => new Date().toISOString();
const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();
const id = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

function seedStore() {
  const restaurants = [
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

  const dishes = {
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

  const redeemItems = {
    'rest-1': [{ id: 'reward-1', emoji: '🎁', name: 'Free Dessert', pointsNeeded: 120, isActive: true }],
    'rest-2': [{ id: 'reward-2', emoji: '🥤', name: 'Free Drink', pointsNeeded: 90, isActive: true }],
  };

  const customers = [
    {
      id: 'cust-1',
      name: 'Aisha Khan',
      email: 'aisha@example.com',
      phone: '+91 90000 11111',
      createdAt: daysAgo(30),
      _count: { orders: 3, reviews: 2 },
    },
    {
      id: 'cust-2',
      name: 'Rohan Mehta',
      email: 'rohan@example.com',
      phone: '+91 90000 22222',
      createdAt: daysAgo(12),
      _count: { orders: 2, reviews: 1 },
    },
  ];

  const orders = [
    {
      id: 'order-1',
      createdAt: daysAgo(1),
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
      createdAt: daysAgo(2),
      pendingReviews: 0,
      status: 'DELIVERED',
      reviewedDishIds: ['dish-3'],
      userId: 'cust-2',
      items: [
        { dishId: 'dish-3', quantity: 3 },
      ],
    },
  ];

  const reviews = [
    {
      id: 'rev-1',
      rating: 5,
      text: 'Absolutely delicious!',
      createdAt: daysAgo(3),
      user: { name: 'Aisha Khan', email: 'aisha@example.com' },
      dish: { id: 'dish-1', name: 'Butter Chicken', emoji: '🍗', restaurant: { id: 'rest-1', name: 'Foodie Plaza' } },
    },
  ];

  const pointsByRestaurant = { 'rest-1': 140, 'rest-2': 60 };
  const rewardHistory = [
    {
      id: 'hist-1',
      type: 'EARNED',
      points: 40,
      description: 'Reviewed Butter Chicken',
      restaurant: { id: 'rest-1', name: 'Foodie Plaza', emoji: '🍴' },
      createdAt: daysAgo(2),
    },
  ];

  return { restaurants, dishes, redeemItems, customers, orders, reviews, pointsByRestaurant, rewardHistory };
}

const store = seedStore();

function dishById(dishId) {
  return Object.values(store.dishes).flat().find((d) => d.id === dishId);
}

function restaurantByDishId(dishId) {
  return store.restaurants.find((r) => (store.dishes[r.id] || []).some((d) => d.id === dishId));
}

function enrichOrder(order) {
  const items = (order.items || []).map((i) => ({ ...i, dish: dishById(i.dishId) }));
  const restaurant = restaurantByDishId(order.items?.[0]?.dishId) || store.restaurants[0];
  const user = store.customers.find((c) => c.id === order.userId) || store.customers[0];
  const total = items.reduce((s, i) => s + (i.quantity || 0) * (i.dish?.price || 0), 0);
  return { ...order, items, restaurant, user, total };
}

// ── Auth ───────────────────────────────────────────────────
app.post('/api/auth/admin/login', (req, res) => {
  res.json({ accessToken: 'mock-admin-token' });
});

app.post('/api/auth/login', (req, res) => {
  res.json({ accessToken: 'mock-user-token', refreshToken: 'mock-refresh' });
});

app.post('/api/auth/register', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ id: 'guest', name: 'Guest User', email: 'demo@foodie.in' });
});

// ── Admin ──────────────────────────────────────────────────
app.get('/api/admin/dashboard', (req, res) => {
  const orders = store.orders || [];
  const totalOrders = orders.length;
  const pendingReview = orders.reduce((s, o) => s + (o.pendingReviews || 0), 0);
  const completedOrders = orders.filter((o) => (o.pendingReviews || 0) === 0).length;

  const ordersPerDay = Array.from({ length: 7 }).map((_, i) => {
    const day = new Date(Date.now() - (6 - i) * 86400000);
    const label = day.toLocaleDateString('en-IN', { weekday: 'short' });
    const count = orders.filter((o) => new Date(o.createdAt).toDateString() === day.toDateString()).length;
    return { day: label, orders: count };
  });

  const dishCounts = {};
  orders.forEach((o) => {
    (o.items || []).forEach((i) => {
      dishCounts[i.dishId] = (dishCounts[i.dishId] || 0) + (i.quantity || 1);
    });
  });

  const topDishes = Object.values(store.dishes).flat()
    .map((d) => ({
      ...d,
      totalOrdered: Math.max(1, dishCounts[d.id] || 0),
      restaurant: store.restaurants.find((r) => r.id === d.restaurantId),
    }))
    .sort((a, b) => b.totalOrdered - a.totalOrdered)
    .slice(0, 5);

  const reviewed = totalOrders - orders.filter((o) => (o.pendingReviews || 0) > 0).length;

  res.json({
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
});

app.get('/api/admin/restaurants', (req, res) => res.json(store.restaurants));
app.post('/api/admin/restaurants', (req, res) => {
  const created = { id: id('rest'), isActive: true, ...req.body };
  store.restaurants.push(created);
  store.dishes[created.id] = [];
  store.redeemItems[created.id] = [];
  res.json(created);
});
app.patch('/api/admin/restaurants/:id', (req, res) => {
  store.restaurants = store.restaurants.map((r) => (r.id === req.params.id ? { ...r, ...req.body } : r));
  res.json(store.restaurants.find((r) => r.id === req.params.id));
});

app.get('/api/admin/restaurants/:id/dishes', (req, res) => res.json(store.dishes[req.params.id] || []));
app.post('/api/admin/restaurants/:id/dishes', (req, res) => {
  const list = store.dishes[req.params.id] || [];
  const created = { id: id('dish'), restaurantId: req.params.id, ...req.body, price: Number(req.body.price) };
  list.push(created);
  store.dishes[req.params.id] = list;
  res.json(created);
});
app.patch('/api/admin/dishes/:id', (req, res) => {
  Object.keys(store.dishes).forEach((rid) => {
    store.dishes[rid] = store.dishes[rid].map((d) => (d.id === req.params.id ? { ...d, ...req.body } : d));
  });
  res.json(dishById(req.params.id));
});
app.delete('/api/admin/dishes/:id', (req, res) => {
  Object.keys(store.dishes).forEach((rid) => {
    store.dishes[rid] = store.dishes[rid].filter((d) => d.id !== req.params.id);
  });
  res.json({ ok: true });
});

app.get('/api/admin/restaurants/:id/redeem-items', (req, res) => res.json(store.redeemItems[req.params.id] || []));
app.post('/api/admin/restaurants/:id/redeem-items', (req, res) => {
  const list = store.redeemItems[req.params.id] || [];
  const created = { id: id('reward'), isActive: true, ...req.body, pointsNeeded: Number(req.body.pointsNeeded) };
  list.push(created);
  store.redeemItems[req.params.id] = list;
  res.json(created);
});
app.patch('/api/admin/redeem-items/:id', (req, res) => {
  Object.keys(store.redeemItems).forEach((rid) => {
    store.redeemItems[rid] = store.redeemItems[rid].map((r) => (r.id === req.params.id ? { ...r, ...req.body } : r));
  });
  const updated = Object.values(store.redeemItems).flat().find((r) => r.id === req.params.id);
  res.json(updated);
});
app.delete('/api/admin/redeem-items/:id', (req, res) => {
  Object.keys(store.redeemItems).forEach((rid) => {
    store.redeemItems[rid] = store.redeemItems[rid].filter((r) => r.id !== req.params.id);
  });
  res.json({ ok: true });
});

app.get('/api/admin/orders', (req, res) => {
  const { page = 1, limit = 15, restaurantId, status } = req.query;
  const list = store.orders.map(enrichOrder).filter((o) => {
    if (restaurantId && o.restaurant?.id !== restaurantId) return false;
    if (status && o.status !== status) return false;
    return true;
  });
  const p = Number(page);
  const l = Number(limit);
  const start = (p - 1) * l;
  const paged = list.slice(start, start + l);
  res.json({ orders: paged, total: list.length, totalPages: Math.max(1, Math.ceil(list.length / l)) });
});

app.get('/api/admin/reviews', (req, res) => {
  const { page = 1, limit = 15, restaurantId, rating } = req.query;
  const list = store.reviews.filter((r) => {
    if (restaurantId && r.dish?.restaurant?.id !== restaurantId) return false;
    if (rating && String(r.rating) !== String(rating)) return false;
    return true;
  });
  const p = Number(page);
  const l = Number(limit);
  const start = (p - 1) * l;
  const paged = list.slice(start, start + l);
  res.json({ reviews: paged, total: list.length, totalPages: Math.max(1, Math.ceil(list.length / l)) });
});

app.get('/api/admin/customers', (req, res) => res.json(store.customers));

// ── Customer ───────────────────────────────────────────────
app.get('/api/restaurants', (req, res) => res.json(store.restaurants));

app.get('/api/restaurants/:id', (req, res) => {
  const restaurant = store.restaurants.find((r) => r.id === req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Not found' });
  res.json({ ...restaurant, dishes: store.dishes[req.params.id] || [] });
});

app.get('/api/restaurants/:id/rewards-summary', (req, res) => {
  const restaurant = store.restaurants.find((r) => r.id === req.params.id);
  res.json({
    restaurant,
    points: store.pointsByRestaurant[req.params.id] || 0,
    redeemItems: store.redeemItems[req.params.id] || [],
  });
});

app.post('/api/orders', (req, res) => {
  const { restaurantId, items = [] } = req.body;
  const restaurant = store.restaurants.find((r) => r.id === restaurantId);
  const orderItems = items.map((i) => ({
    dishId: i.dishId,
    quantity: i.quantity,
    dish: dishById(i.dishId),
  }));
  const total = orderItems.reduce((s, i) => s + (i.quantity || 0) * (i.dish?.price || 0), 0);
  const order = {
    id: id('order'),
    createdAt: nowIso(),
    status: 'PLACED',
    pendingReviews: orderItems.length,
    reviewedDishIds: [],
    userId: 'cust-1',
    items: orderItems.map(({ dish, ...rest }) => rest),
  };
  store.orders.unshift(order);
  res.json({ ...order, restaurant, items: orderItems, total });
});

app.get('/api/orders', (req, res) => {
  res.json(store.orders.map(enrichOrder));
});

app.get('/api/orders/:id', (req, res) => {
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Not found' });
  res.json(enrichOrder(order));
});

app.post('/api/reviews', (req, res) => {
  const { orderId, reviews = [] } = req.body;
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const reviewed = new Set(order.reviewedDishIds || []);
  reviews.forEach((r) => reviewed.add(r.dishId));
  order.reviewedDishIds = Array.from(reviewed);
  order.pendingReviews = Math.max(0, order.items.length - order.reviewedDishIds.length);

  reviews.forEach((r) => {
    const dish = dishById(r.dishId);
    if (!dish) return;
    dish.reviews = dish.reviews || [];
    dish.reviews.unshift({ rating: r.rating, text: r.text, user: { name: 'Guest User' } });
    const avg = dish.reviews.reduce((s, rr) => s + rr.rating, 0) / dish.reviews.length;
    dish.avgRating = Number(avg.toFixed(1));

    store.reviews.unshift({
      id: id('rev'),
      rating: r.rating,
      text: r.text,
      createdAt: nowIso(),
      user: { name: 'Guest User', email: 'demo@foodie.in' },
      dish: {
        id: dish.id,
        name: dish.name,
        emoji: dish.emoji,
        restaurant: store.restaurants.find((rest) => rest.id === dish.restaurantId),
      },
    });
  });

  const restaurantId = restaurantByDishId(order.items?.[0]?.dishId)?.id;
  const pointsEarned = Math.floor(enrichOrder(order).total * 0.1);
  if (restaurantId) {
    store.pointsByRestaurant[restaurantId] = (store.pointsByRestaurant[restaurantId] || 0) + pointsEarned;
    store.rewardHistory.unshift({
      id: id('hist'),
      type: 'EARNED',
      points: pointsEarned,
      description: `Reviewed order ${order.id}`,
      restaurant: store.restaurants.find((r) => r.id === restaurantId),
      createdAt: nowIso(),
    });
  }

  res.json({ pointsEarned });
});

app.get('/api/reviews/dish/:dishId', (req, res) => {
  const dish = dishById(req.params.dishId);
  res.json(dish?.reviews || []);
});

app.get('/api/rewards/my', (req, res) => {
  const summary = store.restaurants.map((r) => ({
    restaurant: r,
    points: store.pointsByRestaurant[r.id] || 0,
  }));
  res.json({ summary, history: store.rewardHistory });
});

app.post('/api/rewards/redeem', (req, res) => {
  const { redeemItemId } = req.body;
  const item = Object.values(store.redeemItems).flat().find((i) => i.id === redeemItemId);
  if (!item) return res.status(404).json({ error: 'Reward not found' });
  const restaurantId = Object.keys(store.redeemItems).find((k) => store.redeemItems[k].some((i) => i.id === redeemItemId));
  const current = store.pointsByRestaurant[restaurantId] || 0;
  if (current < item.pointsNeeded) return res.status(400).json({ error: 'Not enough points' });
  store.pointsByRestaurant[restaurantId] = current - item.pointsNeeded;
  store.rewardHistory.unshift({
    id: id('hist'),
    type: 'REDEEMED',
    points: item.pointsNeeded,
    description: `Redeemed ${item.name}`,
    restaurant: store.restaurants.find((r) => r.id === restaurantId),
    createdAt: nowIso(),
  });
  res.json({ remainingPoints: store.pointsByRestaurant[restaurantId] });
});

app.listen(PORT, () => {
  console.log(`Mock API server running on http://localhost:${PORT}`);
});
