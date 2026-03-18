// src/routes/admin.js
const router = require('express').Router();
const prisma = require('../utils/prisma');
const { requireAdmin } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// ── DASHBOARD ────────────────────────────────────────────

// GET /api/admin/dashboard
router.get('/dashboard', requireAdmin, async (req, res, next) => {
  try {
    const [totalOrders, totalCustomers, totalReviews] = await Promise.all([
      prisma.order.count(),
      prisma.user.count(),
      prisma.review.count(),
    ]);

    const pendingOrders = await prisma.order.count({
      where: {
        NOT: {
          items: {
            every: {
              dish: { reviews: { some: {} } },
            },
          },
        },
      },
    });

    // Orders per day — last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentOrders = await prisma.order.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true },
    });

    const ordersPerDay = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-IN', { weekday: 'short' });
      ordersPerDay[key] = 0;
    }
    recentOrders.forEach(o => {
      const key = new Date(o.createdAt).toLocaleDateString('en-IN', { weekday: 'short' });
      if (ordersPerDay[key] !== undefined) ordersPerDay[key]++;
    });

    // Review status
    const reviewedOrders = await prisma.order.count({ where: { status: 'DELIVERED' } });

    // Top 5 most ordered dishes
    const topDishes = await prisma.orderItem.groupBy({
      by: ['dishId'],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    });
    const topDishDetails = await Promise.all(
      topDishes.map(async td => {
        const dish = await prisma.dish.findUnique({
          where: { id: td.dishId },
          select: { name: true, emoji: true, restaurant: { select: { name: true } } },
        });
        return { ...dish, totalOrdered: td._sum.quantity };
      })
    );

    res.json({
      stats: {
        totalOrders,
        pendingReview: pendingOrders,
        completedOrders: reviewedOrders,
        totalCustomers,
        totalReviews,
      },
      ordersPerDay: Object.entries(ordersPerDay).map(([day, count]) => ({ day, orders: count })),
      reviewStatus: { reviewed: reviewedOrders, pending: totalOrders - reviewedOrders },
      topDishes: topDishDetails,
    });
  } catch (err) { next(err); }
});

// ── RESTAURANTS ──────────────────────────────────────────

// GET /api/admin/restaurants
router.get('/restaurants', requireAdmin, async (req, res, next) => {
  try {
    const restaurants = await prisma.restaurant.findMany({
      include: { _count: { select: { dishes: true, orders: true } } },
      orderBy: { name: 'asc' },
    });
    res.json(restaurants);
  } catch (err) { next(err); }
});

// POST /api/admin/restaurants
router.post('/restaurants', requireAdmin, async (req, res, next) => {
  try {
    const { name, cuisine, emoji, address, minOrder, deliveryMin, deliveryMax } = req.body;
    const restaurant = await prisma.restaurant.create({
      data: { name, cuisine, emoji: emoji || '🍽', address, minOrder: minOrder || 0, deliveryMin: deliveryMin || 25, deliveryMax: deliveryMax || 40 },
    });
    res.status(201).json(restaurant);
  } catch (err) { next(err); }
});

// PATCH /api/admin/restaurants/:id
router.patch('/restaurants/:id', requireAdmin, async (req, res, next) => {
  try {
    const { name, cuisine, emoji, address, minOrder, deliveryMin, deliveryMax, isOpen } = req.body;
    const restaurant = await prisma.restaurant.update({
      where: { id: req.params.id },
      data: { name, cuisine, emoji, address, minOrder, deliveryMin, deliveryMax, isOpen },
    });
    res.json(restaurant);
  } catch (err) { next(err); }
});

// ── DISHES ────────────────────────────────────────────────

// GET /api/admin/restaurants/:restaurantId/dishes
router.get('/restaurants/:restaurantId/dishes', requireAdmin, async (req, res, next) => {
  try {
    const dishes = await prisma.dish.findMany({
      where: { restaurantId: req.params.restaurantId },
      include: {
        _count: { select: { reviews: true, orderItems: true } },
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    res.json(dishes.map(d => ({ ...d, price: d.price / 100 })));
  } catch (err) { next(err); }
});

// POST /api/admin/restaurants/:restaurantId/dishes
router.post('/restaurants/:restaurantId/dishes', requireAdmin,
  [
    body('name').trim().notEmpty(),
    body('price').isFloat({ min: 1 }),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { name, description, price, emoji, category } = req.body;
      const dish = await prisma.dish.create({
        data: {
          restaurantId: req.params.restaurantId,
          name, description,
          price: Math.round(price * 100), // store in paise
          emoji: emoji || '🍽',
          category: category || 'Main',
        },
      });
      res.status(201).json({ ...dish, price: dish.price / 100 });
    } catch (err) { next(err); }
  }
);

// PATCH /api/admin/dishes/:id
router.patch('/dishes/:id', requireAdmin, async (req, res, next) => {
  try {
    const { name, description, price, emoji, category, isAvailable } = req.body;
    const data = { name, description, emoji, category, isAvailable };
    if (price !== undefined) data.price = Math.round(price * 100);

    const dish = await prisma.dish.update({ where: { id: req.params.id }, data });
    res.json({ ...dish, price: dish.price / 100 });
  } catch (err) { next(err); }
});

// DELETE /api/admin/dishes/:id
router.delete('/dishes/:id', requireAdmin, async (req, res, next) => {
  try {
    await prisma.dish.delete({ where: { id: req.params.id } });
    res.json({ message: 'Dish deleted' });
  } catch (err) { next(err); }
});

// ── REDEEM ITEMS ─────────────────────────────────────────

// GET /api/admin/restaurants/:restaurantId/redeem-items
router.get('/restaurants/:restaurantId/redeem-items', requireAdmin, async (req, res, next) => {
  try {
    const items = await prisma.redeemItem.findMany({ where: { restaurantId: req.params.restaurantId }, orderBy: { pointsNeeded: 'asc' } });
    res.json(items);
  } catch (err) { next(err); }
});

// POST /api/admin/restaurants/:restaurantId/redeem-items
router.post('/restaurants/:restaurantId/redeem-items', requireAdmin,
  [body('name').trim().notEmpty(), body('pointsNeeded').isInt({ min: 1 })],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { name, emoji, pointsNeeded } = req.body;
      const item = await prisma.redeemItem.create({
        data: { restaurantId: req.params.restaurantId, name, emoji: emoji || '🎁', pointsNeeded: Number(pointsNeeded) },
      });
      res.status(201).json(item);
    } catch (err) { next(err); }
  }
);

// PATCH /api/admin/redeem-items/:id
router.patch('/redeem-items/:id', requireAdmin, async (req, res, next) => {
  try {
    const { name, emoji, pointsNeeded, isActive } = req.body;
    const item = await prisma.redeemItem.update({
      where: { id: req.params.id },
      data: { name, emoji, pointsNeeded: pointsNeeded ? Number(pointsNeeded) : undefined, isActive },
    });
    res.json(item);
  } catch (err) { next(err); }
});

// DELETE /api/admin/redeem-items/:id
router.delete('/redeem-items/:id', requireAdmin, async (req, res, next) => {
  try {
    await prisma.redeemItem.delete({ where: { id: req.params.id } });
    res.json({ message: 'Reward deleted' });
  } catch (err) { next(err); }
});

// ── ORDERS ────────────────────────────────────────────────

// GET /api/admin/orders
router.get('/orders', requireAdmin, async (req, res, next) => {
  try {
    const { restaurantId, status, page = 1, limit = 20 } = req.query;
    const where = {};
    if (restaurantId) where.restaurantId = restaurantId;
    if (status) where.status = status;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          restaurant: { select: { id: true, name: true, emoji: true } },
          items: { include: { dish: { select: { name: true, emoji: true } } } },
          reviews: { select: { dishId: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
      prisma.order.count({ where }),
    ]);

    const response = orders.map(o => ({
      ...o,
      subtotal: o.subtotal / 100,
      tax: o.tax / 100,
      total: o.total / 100,
      pendingReviews: o.items.filter(i => !o.reviews.find(r => r.dishId === i.dishId)).length,
      items: o.items.map(i => ({ ...i, price: i.price / 100 })),
    }));

    res.json({ orders: response, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) { next(err); }
});

// ── REVIEWS ───────────────────────────────────────────────

// GET /api/admin/reviews
router.get('/reviews', requireAdmin, async (req, res, next) => {
  try {
    const { restaurantId, rating, page = 1, limit = 20 } = req.query;

    const where = {};
    if (restaurantId) where.dish = { restaurantId };
    if (rating) where.rating = Number(rating);

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: { select: { name: true, email: true } },
          dish: { select: { name: true, emoji: true, restaurantId: true, restaurant: { select: { name: true } } } },
          order: { select: { id: true, createdAt: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
      prisma.review.count({ where }),
    ]);

    res.json({ reviews, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) { next(err); }
});

// ── CUSTOMERS ─────────────────────────────────────────────

// GET /api/admin/customers
router.get('/customers', requireAdmin, async (req, res, next) => {
  try {
    const customers = await prisma.user.findMany({
      select: {
        id: true, name: true, email: true, phone: true, createdAt: true,
        _count: { select: { orders: true, reviews: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(customers);
  } catch (err) { next(err); }
});

module.exports = router;
