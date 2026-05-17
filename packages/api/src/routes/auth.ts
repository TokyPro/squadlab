import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../db/client.js';
import { redis, isRedisAvailable } from '../lib/redis.js';
import { env } from '../lib/env.js';
import { authenticate, type AuthRequest } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function generateTokens(payload: { sub: string; email: string; role: string }) {
  const accessToken = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
  return { accessToken, refreshToken };
}

// POST /auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const member = await prisma.member.findUnique({ where: { email } });
    if (!member) {
      res.status(401).json({ success: false, error: 'Email ou mot de passe incorrect' });
      return;
    }

    const valid = await bcrypt.compare(password, member.passwordHash);
    if (!valid) {
      res.status(401).json({ success: false, error: 'Email ou mot de passe incorrect' });
      return;
    }

    const payload = { sub: member.id, email: member.email, role: member.role };
    const { accessToken, refreshToken } = generateTokens(payload);

    // Store refresh token in Redis (TTL 7 days) — best-effort, not fatal if Redis unavailable
    if (isRedisAvailable()) {
      await redis.setex(`refresh:${member.id}`, 7 * 24 * 3600, refreshToken).catch(() => null);
    }

    res.json({
      success: true,
      data: {
        accessToken,
        refreshToken,
        user: {
          id: member.id,
          name: member.name,
          email: member.email,
          role: member.role,
          avatarInitials: member.avatarInitials,
          avatarColor: member.avatarColor,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = z.object({ refreshToken: z.string() }).parse(req.body);

    let payload: { sub: string; email: string; role: string };
    try {
      payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as typeof payload;
    } catch {
      res.status(401).json({ success: false, error: 'Refresh token invalide' });
      return;
    }

    // Validate stored token — skip check if Redis unavailable (JWT signature is sufficient)
    if (isRedisAvailable()) {
      const stored = await redis.get(`refresh:${payload.sub}`).catch(() => null);
      if (stored !== null && stored !== refreshToken) {
        res.status(401).json({ success: false, error: 'Refresh token révoqué' });
        return;
      }
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens({
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
    });

    if (isRedisAvailable()) {
      await redis.setex(`refresh:${payload.sub}`, 7 * 24 * 3600, newRefreshToken).catch(() => null);
    }

    res.json({ success: true, data: { accessToken, refreshToken: newRefreshToken } });
  } catch (err) {
    next(err);
  }
});

// POST /auth/logout
router.post('/logout', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (req.user?.sub && isRedisAvailable()) {
      await redis.del(`refresh:${req.user.sub}`).catch(() => null);
    }
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
});

// GET /auth/me
router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const member = await prisma.member.findUnique({
      where: { id: req.user!.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        avatarInitials: true,
        avatarColor: true,
        skills: true,
      },
    });
    if (!member) {
      res.status(404).json({ success: false, error: 'Membre non trouvé' });
      return;
    }
    res.json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
});

export default router;
