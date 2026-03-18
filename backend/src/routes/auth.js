// src/routes/auth.js
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const prisma = require('../utils/prisma');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');

// POST /api/auth/register
router.post('/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 chars'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { name, email, password, phone } = req.body;
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) return res.status(409).json({ error: 'Email already registered' });

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({ data: { name, email, passwordHash, phone } });

      const accessToken = signAccessToken({ id: user.id, role: 'user' });
      const refreshToken = signRefreshToken({ id: user.id, role: 'user' });

      res.status(201).json({
        user: { id: user.id, name: user.name, email: user.email },
        accessToken,
        refreshToken,
      });
    } catch (err) { next(err); }
  }
);

// POST /api/auth/login
router.post('/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { email, password } = req.body;
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

      const accessToken = signAccessToken({ id: user.id, role: 'user' });
      const refreshToken = signRefreshToken({ id: user.id, role: 'user' });

      res.json({
        user: { id: user.id, name: user.name, email: user.email, phone: user.phone },
        accessToken,
        refreshToken,
      });
    } catch (err) { next(err); }
  }
);

// POST /api/auth/admin/login
router.post('/admin/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const admin = await prisma.admin.findUnique({ where: { email } });
      if (!admin) return res.status(401).json({ error: 'Invalid credentials' });

      const valid = await bcrypt.compare(password, admin.passwordHash);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

      const accessToken = signAccessToken({ id: admin.id, role: 'admin' });
      const refreshToken = signRefreshToken({ id: admin.id, role: 'admin' });

      res.json({
        admin: { id: admin.id, name: admin.name, email: admin.email },
        accessToken,
        refreshToken,
      });
    } catch (err) { next(err); }
  }
);

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });

    const decoded = verifyRefreshToken(refreshToken);
    const accessToken = signAccessToken({ id: decoded.id, role: decoded.role });

    res.json({ accessToken });
  } catch (err) {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// GET /api/auth/me
router.get('/me', async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token' });
    const { verifyAccessToken } = require('../utils/jwt');
    const decoded = verifyAccessToken(authHeader.split(' ')[1]);
    
    if (decoded.role === 'user') {
      const user = await prisma.user.findUnique({ where: { id: decoded.id }, select: { id:true, name:true, email:true, phone:true, createdAt:true } });
      return res.json({ user, role: 'user' });
    }
    if (decoded.role === 'admin') {
      const admin = await prisma.admin.findUnique({ where: { id: decoded.id }, select: { id:true, name:true, email:true } });
      return res.json({ admin, role: 'admin' });
    }
  } catch (err) { next(err); }
});

module.exports = router;
