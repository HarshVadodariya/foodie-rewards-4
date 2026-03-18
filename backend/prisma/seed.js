// prisma/seed.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin
  const adminHash = await bcrypt.hash('admin123', 10);
  await prisma.admin.upsert({
    where: { email: 'admin@foodierewards.in' },
    update: {},
    create: { name: 'Super Admin', email: 'admin@foodierewards.in', passwordHash: adminHash },
  });

  // Create demo user
  const userHash = await bcrypt.hash('123456', 10);
  const user = await prisma.user.upsert({
    where: { email: 'demo@foodie.in' },
    update: {},
    create: { name: 'Aarav Shah', email: 'demo@foodie.in', passwordHash: userHash, phone: '9876543210' },
  });

  // Create restaurants
  const spiceGarden = await prisma.restaurant.upsert({
    where: { id: 'rest-1' },
    update: {},
    create: { id: 'rest-1', name: 'The Spice Garden', cuisine: 'Indian • North', emoji: '🍛', address: 'Navrangpura, Ahmedabad', minOrder: 199, deliveryMin: 25, deliveryMax: 35 },
  });

  const pastaCo = await prisma.restaurant.upsert({
    where: { id: 'rest-2' },
    update: {},
    create: { id: 'rest-2', name: 'Pasta & Co.', cuisine: 'Italian • Pizza', emoji: '🍕', address: 'CG Road, Ahmedabad', minOrder: 249, deliveryMin: 30, deliveryMax: 45 },
  });

  const dragonWok = await prisma.restaurant.upsert({
    where: { id: 'rest-3' },
    update: {},
    create: { id: 'rest-3', name: 'Dragon Wok', cuisine: 'Chinese • Pan-Asian', emoji: '🥡', address: 'Satellite, Ahmedabad', minOrder: 149, deliveryMin: 20, deliveryMax: 30 },
  });

  // Dishes for Spice Garden
  const dishes = [
    { id: 'dish-101', restaurantId: spiceGarden.id, name: 'Butter Chicken', description: 'Creamy tomato-based curry with tender chicken', price: 24900, emoji: '🍛', category: 'Main' },
    { id: 'dish-102', restaurantId: spiceGarden.id, name: 'Garlic Naan', description: 'Fluffy bread with garlic butter', price: 6900, emoji: '🫓', category: 'Bread' },
    { id: 'dish-103', restaurantId: spiceGarden.id, name: 'Dal Makhani', description: 'Slow-cooked black lentils with cream', price: 18900, emoji: '🫕', category: 'Main' },
    { id: 'dish-104', restaurantId: spiceGarden.id, name: 'Paneer Tikka', description: 'Grilled cottage cheese with spices', price: 22900, emoji: '🧀', category: 'Starter' },
    { id: 'dish-201', restaurantId: pastaCo.id, name: 'Margherita Pizza', description: 'Classic tomato, mozzarella, basil', price: 34900, emoji: '🍕', category: 'Main' },
    { id: 'dish-202', restaurantId: pastaCo.id, name: 'Pasta Arrabiata', description: 'Spicy tomato pasta with penne', price: 27900, emoji: '🍝', category: 'Main' },
    { id: 'dish-203', restaurantId: pastaCo.id, name: 'Tiramisu', description: 'Classic Italian dessert', price: 15900, emoji: '🍰', category: 'Dessert' },
    { id: 'dish-301', restaurantId: dragonWok.id, name: 'Kung Pao Chicken', description: 'Spicy stir-fried chicken with peanuts', price: 26900, emoji: '🍗', category: 'Main' },
    { id: 'dish-302', restaurantId: dragonWok.id, name: 'Fried Rice', description: 'Wok-tossed rice with vegetables', price: 19900, emoji: '🍚', category: 'Main' },
    { id: 'dish-303', restaurantId: dragonWok.id, name: 'Spring Rolls', description: 'Crispy rolls with veggie filling', price: 14900, emoji: '🥟', category: 'Starter' },
    { id: 'dish-304', restaurantId: dragonWok.id, name: 'Manchurian', description: 'Indo-Chinese style veggie balls in sauce', price: 17900, emoji: '🫙', category: 'Main' },
  ];

  for (const dish of dishes) {
    await prisma.dish.upsert({ where: { id: dish.id }, update: {}, create: dish });
  }

  // Redeem items
  const redeemItems = [
    { restaurantId: spiceGarden.id, emoji: '🫓', name: '1 Free Garlic Naan', pointsNeeded: 200 },
    { restaurantId: spiceGarden.id, emoji: '🥤', name: 'Free Lassi', pointsNeeded: 300 },
    { restaurantId: spiceGarden.id, emoji: '🎟', name: '10% Off Next Order', pointsNeeded: 500 },
    { restaurantId: pastaCo.id, emoji: '🍞', name: 'Free Garlic Bread', pointsNeeded: 150 },
    { restaurantId: pastaCo.id, emoji: '🍰', name: 'Free Dessert', pointsNeeded: 400 },
    { restaurantId: dragonWok.id, emoji: '🥟', name: 'Free Spring Rolls', pointsNeeded: 200 },
    { restaurantId: dragonWok.id, emoji: '🍹', name: '1 Free Mocktail', pointsNeeded: 350 },
  ];

  for (const item of redeemItems) {
    await prisma.redeemItem.create({ data: item }).catch(() => {});
  }

  // Seed some reviews
  const order = await prisma.order.create({
    data: {
      userId: user.id, restaurantId: spiceGarden.id, status: 'DELIVERED',
      subtotal: 31800, tax: 1590, total: 33390,
      items: { create: [
        { dishId: 'dish-101', quantity: 1, price: 24900 },
        { dishId: 'dish-102', quantity: 1, price: 6900 },
      ]},
    },
  });

  await prisma.review.createMany({
    data: [
      { userId: user.id, dishId: 'dish-101', orderId: order.id, rating: 5, text: 'Absolutely divine! Perfect spice level.' },
      { userId: user.id, dishId: 'dish-102', orderId: order.id, rating: 5, text: 'Best naan in Ahmedabad!' },
    ],
    skipDuplicates: true,
  });

  await prisma.rewardPoints.create({
    data: { userId: user.id, restaurantId: spiceGarden.id, orderId: order.id, points: 33, type: 'EARNED', description: 'Review bonus for order' },
  });

  console.log('✅ Seed complete!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
