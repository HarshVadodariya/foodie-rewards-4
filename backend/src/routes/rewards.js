// src/routes/rewards.js
const router = require('express').Router();
const prisma = require('../utils/prisma');
const { requireUser } = require('../middleware/auth');

// GET /api/rewards/my - Get all reward points for the current user
router.get('/my', requireUser, async (req, res, next) => {
  try {
    // Get points grouped by restaurant
    const pointsByRestaurant = await prisma.rewardPoints.groupBy({
      by: ['restaurantId'],
      where: { userId: req.user.id },
      _sum: { points: true },
    });

    // Enrich with restaurant details
    const restaurantIds = pointsByRestaurant.map(p => p.restaurantId);
    const restaurants = await prisma.restaurant.findMany({
      where: { id: { in: restaurantIds } },
      select: { id: true, name: true, emoji: true },
    });

    const restMap = Object.fromEntries(restaurants.map(r => [r.id, r]));

    const result = pointsByRestaurant.map(p => ({
      restaurant: restMap[p.restaurantId],
      points: p._sum.points || 0,
    }));

    // Also get history
    const history = await prisma.rewardPoints.findMany({
      where: { userId: req.user.id },
      include: { restaurant: { select: { name: true, emoji: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    res.json({ summary: result, history });
  } catch (err) { next(err); }
});

// POST /api/rewards/redeem - Redeem a reward
router.post('/redeem', requireUser, async (req, res, next) => {
  try {
    const { redeemItemId } = req.body;
    if (!redeemItemId) return res.status(400).json({ error: 'redeemItemId required' });

    const redeemItem = await prisma.redeemItem.findUnique({
      where: { id: redeemItemId },
      include: { restaurant: true },
    });
    if (!redeemItem || !redeemItem.isActive) {
      return res.status(404).json({ error: 'Reward not found or inactive' });
    }

    // Check user's current points at this restaurant
    const agg = await prisma.rewardPoints.aggregate({
      where: { userId: req.user.id, restaurantId: redeemItem.restaurantId },
      _sum: { points: true },
    });
    const currentPoints = agg._sum.points || 0;

    if (currentPoints < redeemItem.pointsNeeded) {
      return res.status(400).json({
        error: 'Insufficient points',
        currentPoints,
        required: redeemItem.pointsNeeded,
      });
    }

    // Deduct points
    await prisma.rewardPoints.create({
      data: {
        userId: req.user.id,
        restaurantId: redeemItem.restaurantId,
        points: -redeemItem.pointsNeeded, // negative = deduction
        type: 'REDEEMED',
        description: `Redeemed: ${redeemItem.name}`,
      },
    });

    res.json({
      message: `Successfully redeemed: ${redeemItem.name}`,
      pointsSpent: redeemItem.pointsNeeded,
      remainingPoints: currentPoints - redeemItem.pointsNeeded,
      reward: redeemItem,
    });
  } catch (err) { next(err); }
});

module.exports = router;
