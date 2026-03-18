// src/routes/orders.js
const router = require('express').Router();
const prisma = require('../utils/prisma');
const { requireUser } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// POST /api/orders - Place a new order
router.post('/',
  requireUser,
  [
    body('restaurantId').notEmpty(),
    body('items').isArray({ min: 1 }),
    body('items.*.dishId').notEmpty(),
    body('items.*.quantity').isInt({ min: 1 }),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { restaurantId, items } = req.body;

      // Validate restaurant
      const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
      if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });

      // Fetch dish prices
      const dishIds = items.map(i => i.dishId);
      const dishes = await prisma.dish.findMany({
        where: { id: { in: dishIds }, restaurantId, isAvailable: true },
      });

      if (dishes.length !== dishIds.length) {
        return res.status(400).json({ error: 'One or more dishes are unavailable' });
      }

      const dishMap = Object.fromEntries(dishes.map(d => [d.id, d]));

      // Calculate totals (in paise)
      const subtotal = items.reduce((sum, item) => sum + dishMap[item.dishId].price * item.quantity, 0);
      const tax = Math.round(subtotal * 0.05);
      const total = subtotal + tax;

      if (total / 100 < restaurant.minOrder) {
        return res.status(400).json({ error: `Minimum order is ₹${restaurant.minOrder}` });
      }

      const order = await prisma.order.create({
        data: {
          userId: req.user.id,
          restaurantId,
          subtotal,
          tax,
          total,
          status: 'PLACED',
          items: {
            create: items.map(item => ({
              dishId: item.dishId,
              quantity: item.quantity,
              price: dishMap[item.dishId].price,
            })),
          },
        },
        include: {
          items: { include: { dish: true } },
          restaurant: true,
        },
      });

      // Convert paise to rupees in response
      const response = {
        ...order,
        subtotal: order.subtotal / 100,
        tax: order.tax / 100,
        total: order.total / 100,
        items: order.items.map(i => ({ ...i, price: i.price / 100, dish: { ...i.dish, price: i.dish.price / 100 } })),
        potentialRewardPoints: Math.floor(total / 100 * 0.1),
      };

      res.status(201).json(response);
    } catch (err) { next(err); }
  }
);

// GET /api/orders - Get user's orders
router.get('/', requireUser, async (req, res, next) => {
  try {
    const { status } = req.query;
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id, ...(status && { status }) },
      include: {
        restaurant: { select: { id: true, name: true, emoji: true } },
        items: {
          include: {
            dish: { select: { id: true, name: true, emoji: true, price: true } },
          },
        },
        reviews: { select: { dishId: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const response = orders.map(o => ({
      ...o,
      subtotal: o.subtotal / 100,
      tax: o.tax / 100,
      total: o.total / 100,
      items: o.items.map(i => ({ ...i, price: i.price / 100, dish: { ...i.dish, price: i.dish.price / 100 } })),
      reviewedDishIds: o.reviews.map(r => r.dishId),
      pendingReviews: o.items.filter(i => !o.reviews.find(r => r.dishId === i.dishId)).length,
    }));

    res.json(response);
  } catch (err) { next(err); }
});

// GET /api/orders/:id - Order detail
router.get('/:id', requireUser, async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        restaurant: true,
        items: { include: { dish: true } },
        reviews: true,
      },
    });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    res.json({
      ...order,
      subtotal: order.subtotal / 100,
      tax: order.tax / 100,
      total: order.total / 100,
      items: order.items.map(i => ({ ...i, price: i.price / 100, dish: { ...i.dish, price: i.dish.price / 100 } })),
    });
  } catch (err) { next(err); }
});

// PATCH /api/orders/:id/status - Update order status (delivery simulation)
router.patch('/:id/status', requireUser, async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['PLACED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status },
    });
    res.json(order);
  } catch (err) { next(err); }
});

module.exports = router;
