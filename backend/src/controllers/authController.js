import bcrypt from 'bcrypt';
import prisma from '../lib/prisma.js';
import { COOKIE_NAME, signToken } from '../utils/token.js';

function setAuthCookie(res, user) {
  res.cookie(COOKIE_NAME, signToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// Never send the password hash to the client
const sanitize = ({ password, ...user }) => user;

// Sign-up is closed: the shop works for guests, and open registration invites bot accounts
export function register(req, res) {
  res.status(403).json({ error: 'Registration is closed' });
}

const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;
// In memory: resets on restart, which is fine for slowing down password guessing
const failures = new Map();

function isLocked(key) {
  const entry = failures.get(key);
  if (!entry) return false;
  if (Date.now() > entry.until) {
    failures.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

function recordFailure(key) {
  if (failures.size > 5000) failures.clear(); // bots can invent endless emails
  const entry = failures.get(key);
  const count = (entry && Date.now() <= entry.until ? entry.count : 0) + 1;
  failures.set(key, { count, until: Date.now() + LOCK_MS });
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Invalid email or password' });

  const key = email.trim().toLowerCase();
  if (isLocked(key)) return res.status(429).json({ error: 'Too many failed attempts, please try again in 15 minutes' });

  // Same message for unknown email and wrong password
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    recordFailure(key);
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  failures.delete(key);
  setAuthCookie(res, user);
  res.json(sanitize(user));
}

export function logout(req, res) {
  res.clearCookie(COOKIE_NAME);
  res.status(204).send();
}

export function me(req, res) {
  if (!req.user) return res.status(401).json({ error: 'Not logged in' });
  res.json(sanitize(req.user));
}

export async function updateMe(req, res) {
  const { firstName, lastName, avatarUrl } = req.body;
  const user = await prisma.user.update({ where: { id: req.user.id }, data: { firstName, lastName, avatarUrl } });
  res.json(sanitize(user));
}

