// src/routes/restaurants.js
const router = require('express').Router();
const prisma = require('../utils/prisma');
const { requireUser } = require('../middleware/auth');

// GET /api/restaurants - List all open restaurants
router.get('/', async (req, res, next) => {
  try {
    const restaurants = await prisma.restaurant.findMany({
      where: { isOpen: true },
      select: {
        id: true, name: true, cuisine: true, emoji: true,
        address: true, minOrder: true, deliveryMin: true, deliveryMax: true,
        _count: { select: { dishes: true } },
      },
      orderBy: { name: 'asc' },
    });
    res.json(restaurants);
  } catch (err) { next(err); }
});

// GET /api/restaurants/:id - Restaurant detail
router.get('/:id', async (req, res, next) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.params.id },
      include: {
        dishes: {
          where: { isAvailable: true },
          include: {
            reviews: {
              select: { rating: true, text: true, createdAt: true, user: { select: { name: true } } },
              orderBy: { createdAt: 'desc' },
              take: 5,
            },
            _count: { select: { reviews: true } },
          },
          orderBy: [{ category: 'asc' }, { name: 'asc' }],
        },
        redeemItems: {
          where: { isActive: true },
          orderBy: { pointsNeeded: 'asc' },
        },
      },
    });
    if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });

    // Add average rating to each dish
    const enriched = {
      ...restaurant,
      dishes: restaurant.dishes.map(d => ({
        ...d,
        price: d.price / 100, // convert paise to rupees
        avgRating: d.reviews.length
          ? +(d.reviews.reduce((s, r) => s + r.rating, 0) / d.reviews.length).toFixed(1)
          : null,
      })),
    };
    res.json(enriched);
  } catch (err) { next(err); }
});

// GET /api/restaurants/:id/rewards-summary - User's points at this restaurant
router.get('/:id/rewards-summary', requireUser, async (req, res, next) => {
  try {
    const agg = await prisma.rewardPoints.aggregate({
      where: { userId: req.user.id, restaurantId: req.params.id },
      _sum: { points: true },
    });
    const total = agg._sum.points || 0;

    const redeemItems = await prisma.redeemItem.findMany({
      where: { restaurantId: req.params.id, isActive: true },
      orderBy: { pointsNeeded: 'asc' },
    });

    res.json({ points: total, redeemItems });
  } catch (err) { next(err); }
});

module.exports = router;
