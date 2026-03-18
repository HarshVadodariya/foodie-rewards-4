// src/routes/reviews.js
const router = require('express').Router();
const prisma = require('../utils/prisma');
const { requireUser } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// POST /api/reviews - Submit reviews for an order (batch)
router.post('/',
  requireUser,
  [
    body('orderId').notEmpty(),
    body('reviews').isArray({ min: 1 }),
    body('reviews.*.dishId').notEmpty(),
    body('reviews.*.rating').isInt({ min: 1, max: 5 }),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { orderId, reviews } = req.body;

      // Verify order belongs to user and is DELIVERED
      const order = await prisma.order.findFirst({
        where: { id: orderId, userId: req.user.id },
        include: {
          items: true,
          reviews: { select: { dishId: true } },
        },
      });
      if (!order) return res.status(404).json({ error: 'Order not found' });

      // Check no duplicate reviews
      const alreadyReviewed = order.reviews.map(r => r.dishId);
      const newDishIds = reviews.map(r => r.dishId);
      const duplicates = newDishIds.filter(id => alreadyReviewed.includes(id));
      if (duplicates.length > 0) {
        return res.status(409).json({ error: 'Some dishes already reviewed', duplicates });
      }

      // Ensure all dishes belong to this order
      const orderDishIds = order.items.map(i => i.dishId);
      const invalid = newDishIds.filter(id => !orderDishIds.includes(id));
      if (invalid.length > 0) {
        return res.status(400).json({ error: 'Some dishes do not belong to this order' });
      }

      // Create all reviews
      await prisma.review.createMany({
        data: reviews.map(r => ({
          userId: req.user.id,
          dishId: r.dishId,
          orderId,
          rating: r.rating,
          text: r.text || null,
        })),
        skipDuplicates: true,
      });

      // Check if ALL dishes in the order are now reviewed
      const totalReviewed = alreadyReviewed.length + reviews.length;
      const allReviewed = totalReviewed >= order.items.length;

      let pointsEarned = 0;
      if (allReviewed) {
        // Award 10% of order total as reward points
        pointsEarned = Math.floor(order.total / 100 * 0.1);

        await prisma.rewardPoints.create({
          data: {
            userId: req.user.id,
            restaurantId: order.restaurantId,
            orderId,
            points: pointsEarned,
            type: 'EARNED',
            description: `Review bonus — Order #${orderId.slice(-6).toUpperCase()}`,
          },
        });

        // Update order status to DELIVERED if not already
        await prisma.order.update({
          where: { id: orderId },
          data: { status: 'DELIVERED' },
        });
      }

      res.status(201).json({
        message: 'Reviews submitted',
        reviewCount: reviews.length,
        allReviewed,
        pointsEarned,
      });
    } catch (err) { next(err); }
  }
);

// GET /api/reviews/dish/:dishId - Get reviews for a specific dish
router.get('/dish/:dishId', async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { dishId: req.params.dishId },
      select: {
        id: true, rating: true, text: true, createdAt: true,
        user: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: Number(req.query.limit) || 20,
    });

    const avgRating = reviews.length
      ? +(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;

    res.json({ reviews, avgRating, total: reviews.length });
  } catch (err) { next(err); }
});

// GET /api/reviews/order/:orderId - Reviews for an order
router.get('/order/:orderId', requireUser, async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { orderId: req.params.orderId, userId: req.user.id },
    });
    res.json(reviews);
  } catch (err) { next(err); }
});

module.exports = router;
