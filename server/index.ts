import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../src/types/models';
import type { BookingStatus } from '../src/types/dashboard';
import {
  calculateBookingTotals,
  canTransitionStatus,
  rankTechniciansForDispatch,
  transitionBookingStatus,
} from '../src/utils/bookingEngine.js';
import {
  AreaModel,
  AuditLogModel,
  BookingModel,
  CouponModel,
  CustomerAddressModel,
  CustomerApplianceModel,
  DispatchOfferModel,
  NotificationModel,
  PayoutRequestModel,
  PendingVerificationModel,
  PlatformSettingsModel,
  ReviewModel,
  ServiceModel,
  ShopModel,
  ShopPartModel,
  SubmissionModel,
  SupportTicketModel,
  TechnicianModel,
  UserModel,
  WarrantyClaimModel,
} from './models.js';
import { seedDatabaseIfEmpty } from './seed.js';

const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI || '';
const IS_PRODUCTION = Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';
const DEV_JWT_SECRET = 'homefix-local-dev-only-secret';
// In production a real secret is mandatory: a well-known fallback would let anyone forge admin tokens.
const JWT_SECRET = process.env.JWT_SECRET || (IS_PRODUCTION ? '' : DEV_JWT_SECRET);

interface JwtPayload {
  uid: string;
  role: UserRole;
}

interface AuthedRequest extends Request {
  authUser?: {
    uid: string;
    name: string;
    nameBn: string;
    email: string;
    phone: string;
    role: UserRole;
    areaId: string;
    photoUrl?: string;
    technicianId?: string;
    shopId?: string;
    walletBalance: number;
    referralCode: string;
  };
}

function sanitizeUser(doc: Record<string, any>) {
  return {
    uid: doc.uid,
    name: doc.name,
    nameBn: doc.nameBn || doc.name,
    email: doc.email,
    phone: doc.phone,
    role: doc.role as UserRole,
    areaId: doc.areaId || 'dhanmondi',
    photoUrl: doc.photoUrl,
    technicianId: doc.technicianId,
    shopId: doc.shopId,
    walletBalance: doc.walletBalance ?? 0,
    referralCode: doc.referralCode ?? '',
  };
}

function signToken(uid: string, role: UserRole): string {
  return jwt.sign({ uid, role } satisfies JwtPayload, JWT_SECRET, { expiresIn: '7d' });
}

function extractToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const match = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('homefix_token='));
    if (match) return decodeURIComponent(match.split('=')[1] ?? '');
  }
  return null;
}

function requireAuth(allowedRoles?: UserRole[]) {
  return async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      const token = extractToken(req);
      if (!token) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
      }
      const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
      const userDoc = await UserModel.findOne({ uid: decoded.uid }).lean();
      if (!userDoc) {
        res.status(401).json({ error: 'Session expired. Please sign in again.' });
        return;
      }
      const clean = sanitizeUser(userDoc as Record<string, any>);
      if (allowedRoles && !allowedRoles.includes(clean.role)) {
        res.status(403).json({ error: `Access denied for role "${clean.role}".` });
        return;
      }
      req.authUser = clean;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired session token.' });
    }
  };
}

async function addAuditLog(
  actorName: string,
  actorRole: UserRole,
  action: string,
  target: string,
  detail: string,
) {
  await AuditLogModel.create({
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    actorName,
    actorRole,
    action,
    target,
    detail,
    at: new Date().toISOString(),
  });
}

async function addNotification(
  role: UserRole | 'all',
  title: string,
  body: string,
  type: 'booking' | 'dispatch' | 'quote' | 'payout' | 'system',
  userId?: string,
) {
  await NotificationModel.create({
    id: `not-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    role,
    userId,
    title,
    body,
    type,
    read: false,
    at: new Date().toISOString(),
  });
}

function setAuthCookie(res: Response, token: string) {
  res.cookie('homefix_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL),
    path: '/',
    maxAge: 7 * 86400000,
  });
}

function normalizePhone(raw: string): string {
  return raw.replace(/[\s-]/g, '').trim();
}

type AuthUser = NonNullable<AuthedRequest['authUser']>;

async function getShopStaffIds(shopId: string): Promise<Set<string>> {
  const [shop, techs] = await Promise.all([
    ShopModel.findOne({ id: shopId }).lean(),
    TechnicianModel.find({ shopId }, { id: 1 }).lean(),
  ]);
  const ids = new Set<string>((shop as any)?.staffIds || []);
  for (const t of techs as any[]) ids.add(t.id);
  return ids;
}

/** Whether a signed-in user is a party to a booking (or an admin). */
async function canAccessBooking(user: AuthUser, booking: any): Promise<boolean> {
  if (!booking) return false;
  switch (user.role) {
    case 'admin':
      return true;
    case 'customer':
      return booking.customerId === user.uid;
    case 'technician': {
      if (!user.technicianId) return false;
      if (booking.technicianId === user.technicianId) return true;
      return Boolean(
        await DispatchOfferModel.exists({ bookingId: booking.id, technicianId: user.technicianId }),
      );
    }
    case 'shop': {
      if (!user.shopId) return false;
      if (booking.shopId === user.shopId) return true;
      if (!booking.technicianId) return false;
      return (await getShopStaffIds(user.shopId)).has(booking.technicianId);
    }
    default:
      return false;
  }
}

/** Loads a booking the caller may act on; sends 404/403 and returns null otherwise. */
async function loadAccessibleBooking(req: AuthedRequest, res: Response): Promise<any | null> {
  const booking = await BookingModel.findOne({ id: req.params.id }).lean();
  if (!booking) {
    res.status(404).json({ error: 'Booking not found.' });
    return null;
  }
  if (!(await canAccessBooking(req.authUser!, booking))) {
    res.status(403).json({ error: 'You do not have access to this booking.' });
    return null;
  }
  return booking;
}

/** Admins may act on any technician; technicians only on their own profile. */
function resolveTechId(req: AuthedRequest): string | undefined {
  const u = req.authUser!;
  return u.role === 'admin' ? req.body?.techId || u.technicianId : u.technicianId;
}

/** Admins may act on any shop; shop owners only on their own shop. */
function resolveShopId(req: AuthedRequest): string | undefined {
  const u = req.authUser!;
  return u.role === 'admin' ? req.body?.shopId || u.shopId : u.shopId;
}

const app = express();
app.disable('x-powered-by');

// Express 4 does not catch rejected promises from async handlers; without this a
// thrown DB error leaves the request hanging until the serverless timeout.
function wrapAsync(fn: unknown) {
  if (typeof fn !== 'function' || fn.length >= 4) return fn;
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = (fn as (...a: unknown[]) => unknown)(req, res, next);
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        (result as Promise<unknown>).catch(next);
      }
    } catch (err) {
      next(err);
    }
  };
}
for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
  const original = (app[method] as (...a: unknown[]) => unknown).bind(app);
  (app as any)[method] = (route: unknown, ...handlers: unknown[]) =>
    handlers.length === 0 ? original(route) : original(route, ...handlers.map(wrapAsync));
}

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // API responses are per-user by default; public routes opt in to caching explicitly.
  res.setHeader('Cache-Control', 'no-store');
  next();
});
// Vercel caps request bodies at 4.5 MB.
app.use(express.json({ limit: '4mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    jwtConfigured: Boolean(process.env.JWT_SECRET),
    runtime: process.env.VERCEL ? 'vercel' : 'node',
    time: new Date().toISOString(),
  });
});

// ==================== PUBLIC DIRECTORY ====================
app.get('/api/directory', async (_req, res) => {
  try {
    // Public catalogue: let Vercel's CDN serve it for a few seconds, then revalidate in the background.
    res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');
    const [services, areas, technicians, shops, reviews] = await Promise.all([
      ServiceModel.find({ isActive: true }).lean(),
      AreaModel.find({ isActive: true }).lean(),
      TechnicianModel.find().lean(),
      ShopModel.find().lean(),
      ReviewModel.find().lean(),
    ]);

    const servicePriceLimits: Record<string, { minPrice: number; maxPrice: number; visitFee: number }> = {};
    for (const s of services as any[]) {
      servicePriceLimits[s.id] = {
        minPrice: s.minPrice,
        maxPrice: s.maxPrice,
        visitFee: s.visitFee,
      };
    }

    const hiddenReviewIds = (reviews as any[]).filter((r) => r.hidden).map((r) => r.id);
    const reviewReplies: Record<string, string> = {};
    for (const r of reviews as any[]) {
      if (r.reply) reviewReplies[r.id] = r.reply;
    }

    res.json({
      services,
      areas,
      technicians,
      shops,
      reviews,
      servicePriceLimits,
      hiddenReviewIds,
      reviewReplies,
    });
  } catch (err) {
    console.error('Directory fetch error:', err);
    res.status(500).json({ error: 'Failed to load directory data.' });
  }
});

app.post('/api/submissions', async (req, res) => {
  try {
    const { type, payload } = req.body ?? {};
    const record = await SubmissionModel.create({
      id: `HF-${Math.floor(100000 + Math.random() * 900000)}`,
      type: String(type || 'contact'),
      createdAt: new Date().toISOString(),
      payload: payload ?? {},
    });

    if (type === 'technician_application' && payload?.fullName) {
      await PendingVerificationModel.create({
        id: `ver-${Date.now()}`,
        entityType: 'technician',
        name: String(payload.fullName),
        phone: String(payload.phone || ''),
        areaId: String(payload.primaryArea || 'dhanmondi'),
        specialty: String(payload.primaryService || 'General Repair'),
        documentLabel: `NID + Application (${record.id})`,
        submittedAt: new Date().toISOString(),
        status: 'pending',
      });
    } else if (type === 'shop_registration' && payload?.shopName) {
      await PendingVerificationModel.create({
        id: `ver-${Date.now()}`,
        entityType: 'shop',
        name: String(payload.shopName),
        phone: String(payload.phone || ''),
        areaId: String(payload.primaryArea || 'gulshan'),
        specialty: 'Repair Shop Registration',
        documentLabel: `Trade License (${record.id})`,
        submittedAt: new Date().toISOString(),
        status: 'pending',
      });
    }

    res.status(201).json({
      id: record.id,
      type: record.type,
      createdAt: record.createdAt,
      payload: record.payload,
    });
  } catch (err) {
    console.error('Submission error:', err);
    res.status(500).json({ error: 'Failed to save submission.' });
  }
});

// ==================== AUTHENTICATION ====================
app.post('/api/auth/register', async (req, res) => {
  try {
    const {
      role,
      name,
      email,
      phone,
      password,
      areaId = 'dhanmondi',
      specialty,
      serviceId,
      experienceYears,
      shopName,
      shopAddress,
    } = req.body ?? {};

    if (!['customer', 'technician', 'shop'].includes(role)) {
      res.status(400).json({ error: 'Choose Customer, Technician, or Repair Shop role.' });
      return;
    }
    if (!name || String(name).trim().length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const cleanPhone = normalizePhone(String(phone || ''));
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      res.status(400).json({ error: 'Enter a valid Bangladesh phone number (e.g. 01712345678).' });
      return;
    }
    if (!password || String(password).length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await UserModel.findOne({
      $or: [{ email: cleanEmail }, { phone: cleanPhone }],
    }).lean();
    if (existing) {
      res.status(409).json({ error: 'An account with this email or phone number already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const uid = `usr-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
    const cleanName = String(name).trim();
    let technicianId: string | undefined;
    let shopId: string | undefined;

    if (role === 'technician') {
      technicianId = `tech-${Date.now()}`;
      const chosenServiceId = String(serviceId || 'ac-repair');
      const svc = await ServiceModel.findOne({ id: chosenServiceId }).lean();
      const specLabel = String(specialty || (svc as any)?.name || 'Home Appliance Repair').trim();
      await TechnicianModel.create({
        id: technicianId,
        name: cleanName,
        nameBn: cleanName,
        photoUrl: '/src/assets/images/tech_ac_specialist_1795926272768.jpg',
        specialty: specLabel,
        specialtyBn: specLabel,
        tagline: `Verified ${specLabel} specialist serving ${areaId}`,
        taglineBn: `${areaId} এলাকায় দক্ষ ${specLabel} টেকনিশিয়ান`,
        bio: `${cleanName} joined HomeFix Dhaka with ${Number(experienceYears) || 2} years of hands-on repair experience.`,
        bioBn: `${cleanName} হোমফিক্স ঢাকায় অভিজ্ঞ টেকনিশিয়ান হিসেবে যুক্ত হয়েছেন।`,
        experienceYears: Number(experienceYears) || 2,
        skills: [specLabel],
        serviceIds: [chosenServiceId],
        areaIds: [areaId],
        primaryAreaId: areaId,
        isOnline: true,
        isVerified: false,
        rating: 5.0,
        ratingCount: 1,
        jobsCompleted: 0,
        acceptanceRate: 100,
        completionRate: 100,
        responseMinutes: 15,
        priceLevel: 2,
        tier: 'Bronze',
        badges: ['New Pro'],
        certifications: ['HomeFix Onboarding'],
        priceOverrides: {},
        languages: ['Bangla', 'English'],
        availabilityHours: '9:00 AM – 9:00 PM',
        portfolio: [],
      });

      await PendingVerificationModel.create({
        id: `ver-${Date.now()}`,
        entityType: 'technician',
        entityId: technicianId,
        name: cleanName,
        phone: cleanPhone,
        areaId,
        specialty: specLabel,
        documentLabel: 'New Technician Account Signup',
        submittedAt: new Date().toISOString(),
        status: 'pending',
      });
    } else if (role === 'shop') {
      shopId = `shop-${Date.now()}`;
      const title = String(shopName || `${cleanName} Repair Center`).trim();
      const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
      await ShopModel.create({
        id: shopId,
        slug,
        name: title,
        nameBn: title,
        coverUrl: '/src/assets/images/cta_partner_workshop_1795926275704.jpg',
        tagline: `Multi-technician repair center in ${areaId}`,
        taglineBn: `${areaId} এলাকায় নির্ভরযোগ্য রিপেয়ার শপ`,
        about: `Registered Dhaka repair center managed by ${cleanName}.`,
        aboutBn: `${cleanName} পরিচালিত ঢাকার রিপেয়ার সেন্টার।`,
        areaIds: [areaId],
        primaryAreaId: areaId,
        address: String(shopAddress || `${areaId}, Dhaka`).trim(),
        isVerified: false,
        isOnline: true,
        rating: 5.0,
        ratingCount: 1,
        jobsCompleted: 0,
        responseMinutes: 15,
        priceLevel: 2,
        staffIds: [],
        serviceIds: ['ac-repair', 'fridge', 'electrical'],
        establishedYear: 2026,
        hours: '9:00 AM – 9:00 PM',
        extraStaff: [],
      });

      await PendingVerificationModel.create({
        id: `ver-${Date.now()}`,
        entityType: 'shop',
        entityId: shopId,
        name: title,
        phone: cleanPhone,
        areaId,
        specialty: 'Repair Shop Account',
        documentLabel: 'New Shop Account Signup',
        submittedAt: new Date().toISOString(),
        status: 'pending',
      });
    }

    const referralCode = `${cleanName.split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) || 'HOMEFIX'}${Math.floor(10 + Math.random() * 89)}`;

    const userDoc = await UserModel.create({
      uid,
      name: cleanName,
      nameBn: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash,
      role,
      areaId,
      technicianId,
      shopId,
      walletBalance: role === 'customer' ? 150 : 0,
      referralCode,
    });

    const user = sanitizeUser(userDoc.toObject());
    const token = signToken(user.uid, user.role);
    setAuthCookie(res, token);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Could not create account. Please try again.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier, password, role } = req.body ?? {};
    if (!identifier || !password) {
      res.status(400).json({ error: 'Enter your email/phone and password.' });
      return;
    }
    if (role && !['customer', 'technician', 'shop'].includes(role)) {
      res.status(403).json({ error: 'Use the dedicated Admin portal (/admin) for Admin sign in.' });
      return;
    }

    const rawId = String(identifier).trim();
    const cleanPhone = normalizePhone(rawId);
    const cleanEmail = rawId.toLowerCase();

    const userDoc = await UserModel.findOne({
      $or: [{ email: cleanEmail }, { phone: cleanPhone }],
    }).lean();

    if (!userDoc) {
      res.status(401).json({ error: 'No account found with that email or phone number.' });
      return;
    }

    if ((userDoc as any).role === 'admin') {
      res.status(403).json({ error: 'Admin accounts must sign in at /admin.' });
      return;
    }

    if (role && (userDoc as any).role !== role) {
      res.status(403).json({
        error: `This account is registered as "${(userDoc as any).role}", not "${role}". Switch role tab and try again.`,
      });
      return;
    }

    const valid = await bcrypt.compare(String(password), (userDoc as any).passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Incorrect password. Please try again.' });
      return;
    }

    const user = sanitizeUser(userDoc as Record<string, any>);
    const token = signToken(user.uid, user.role);
    setAuthCookie(res, token);
    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

app.post('/api/auth/admin-login', async (req, res) => {
  try {
    const { identifier, password } = req.body ?? {};
    if (!identifier || !password) {
      res.status(400).json({ error: 'Enter your Admin ID / email and password.' });
      return;
    }

    const rawId = String(identifier).trim().toLowerCase();
    const adminQuery =
      rawId === 'admin'
        ? { role: 'admin' }
        : {
          role: 'admin',
          $or: [{ email: rawId }, { uid: rawId }, { phone: normalizePhone(rawId) }],
        };

    const adminDoc = await UserModel.findOne(adminQuery).lean();
    if (!adminDoc) {
      res.status(401).json({ error: 'Invalid Admin credentials.' });
      return;
    }

    const valid = await bcrypt.compare(String(password), (adminDoc as any).passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid Admin credentials.' });
      return;
    }

    const user = sanitizeUser(adminDoc as Record<string, any>);
    const token = signToken(user.uid, 'admin');
    setAuthCookie(res, token);
    res.json({ token, user });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Admin sign in failed.' });
  }
});

app.get('/api/auth/me', requireAuth(), (req: AuthedRequest, res) => {
  res.json({ user: req.authUser });
});

app.patch('/api/auth/profile', requireAuth(), async (req: AuthedRequest, res) => {
  try {
    const { name, phone, areaId, photoUrl } = req.body ?? {};
    const patch: Record<string, string> = {};
    if (name && String(name).trim()) {
      patch.name = String(name).trim();
      patch.nameBn = String(name).trim();
    }
    if (phone && String(phone).trim()) patch.phone = normalizePhone(String(phone));
    if (areaId && String(areaId).trim()) patch.areaId = String(areaId).trim();
    if (typeof photoUrl === 'string') {
      const cleanedUrl = photoUrl.trim();
      if (
        cleanedUrl === '' ||
        cleanedUrl.startsWith('data:image/') ||
        cleanedUrl.startsWith('http://') ||
        cleanedUrl.startsWith('https://') ||
        cleanedUrl.startsWith('/')
      ) {
        patch.photoUrl = cleanedUrl;
      }
    }

    const updated = await UserModel.findOneAndUpdate(
      { uid: req.authUser!.uid },
      { $set: patch },
      { new: true },
    ).lean();

    if (req.authUser!.role === 'technician' && req.authUser!.technicianId) {
      const techPatch: Record<string, string> = {};
      if (patch.name) {
        techPatch.name = patch.name;
        techPatch.nameBn = patch.name;
      }
      if (typeof patch.photoUrl === 'string') {
        techPatch.photoUrl = patch.photoUrl;
      }
      if (Object.keys(techPatch).length > 0) {
        await TechnicianModel.updateOne(
          { id: req.authUser!.technicianId },
          { $set: techPatch },
        );
      }
    }

    res.json({ user: sanitizeUser(updated as Record<string, any>) });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Could not update profile.' });
  }
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('homefix_token', { path: '/' });
  res.json({ ok: true });
});

// ==================== OPERATIONAL BOOTSTRAP ====================
app.get('/api/ops/bootstrap', requireAuth(), async (req: AuthedRequest, res) => {
  try {
    const u = req.authUser!;
    const [settingsDoc, services, technicians, shops, reviews] = await Promise.all([
      PlatformSettingsModel.findOne({ key: 'global' }).lean(),
      ServiceModel.find().lean(),
      TechnicianModel.find().lean(),
      ShopModel.find().lean(),
      ReviewModel.find().lean(),
    ]);

    const platformSettings = settingsDoc
      ? {
        commissionRate: (settingsDoc as any).commissionRate,
        searchRadiusKm: (settingsDoc as any).searchRadiusKm,
        offerTimeoutSec: (settingsDoc as any).offerTimeoutSec,
        maxWaves: (settingsDoc as any).maxWaves,
        taxRate: (settingsDoc as any).taxRate,
        surgeEnabled: (settingsDoc as any).surgeEnabled,
        surgeMultiplier: (settingsDoc as any).surgeMultiplier,
      }
      : {
        commissionRate: 18,
        searchRadiusKm: 6,
        offerTimeoutSec: 90,
        maxWaves: 3,
        taxRate: 0,
        surgeEnabled: false,
        surgeMultiplier: 1.15,
      };

    const techOnlineOverrides: Record<string, boolean> = {};
    const techAreaOverrides: Record<string, string[]> = {};
    const techPriceOverrides: Record<string, Record<string, number>> = {};
    for (const t of technicians as any[]) {
      techOnlineOverrides[t.id] = Boolean(t.isOnline);
      techAreaOverrides[t.id] = t.areaIds || [];
      techPriceOverrides[t.id] = t.priceOverrides || {};
    }

    const shopExtraStaff: Record<string, any[]> = {};
    for (const s of shops as any[]) {
      if (Array.isArray(s.extraStaff) && s.extraStaff.length > 0) {
        shopExtraStaff[s.id] = s.extraStaff;
      }
    }

    const servicePriceLimits: Record<string, { minPrice: number; maxPrice: number; visitFee: number }> = {};
    for (const s of services as any[]) {
      servicePriceLimits[s.id] = {
        minPrice: s.minPrice,
        maxPrice: s.maxPrice,
        visitFee: s.visitFee,
      };
    }

    const hiddenReviewIds = (reviews as any[]).filter((r) => r.hidden).map((r) => r.id);
    const reviewReplies: Record<string, string> = {};
    for (const r of reviews as any[]) {
      if (r.reply) reviewReplies[r.id] = r.reply;
    }

    let bookings: any[] = [];
    let offers: any[] = [];
    let addresses: any[] = [];
    let appliances: any[] = [];
    let coupons: any[] = [];
    let payouts: any[] = [];
    let warrantyClaims: any[] = [];
    let tickets: any[] = [];
    let notifications: any[] = [];
    let auditLogs: any[] = [];
    let shopParts: any[] = [];
    let pendingVerifications: any[] = [];
    let usersList: any[] = [];

    if (u.role === 'admin') {
      [
        bookings,
        offers,
        addresses,
        appliances,
        coupons,
        payouts,
        warrantyClaims,
        tickets,
        notifications,
        auditLogs,
        shopParts,
        pendingVerifications,
        usersList,
      ] = await Promise.all([
        BookingModel.find().sort({ createdAt: -1 }).lean(),
        DispatchOfferModel.find().sort({ sentAt: -1 }).lean(),
        CustomerAddressModel.find().lean(),
        CustomerApplianceModel.find().lean(),
        CouponModel.find().lean(),
        PayoutRequestModel.find().sort({ requestedAt: -1 }).lean(),
        WarrantyClaimModel.find().sort({ createdAt: -1 }).lean(),
        SupportTicketModel.find().sort({ createdAt: -1 }).lean(),
        NotificationModel.find().sort({ at: -1 }).limit(40).lean(),
        AuditLogModel.find().sort({ at: -1 }).limit(50).lean(),
        ShopPartModel.find().lean(),
        PendingVerificationModel.find().sort({ submittedAt: -1 }).lean(),
        UserModel.find().lean(),
      ]);
      usersList = usersList.map(sanitizeUser);
    } else if (u.role === 'customer') {
      [bookings, addresses, appliances, coupons, warrantyClaims, tickets, notifications] =
        await Promise.all([
          BookingModel.find({ customerId: u.uid }).sort({ createdAt: -1 }).lean(),
          CustomerAddressModel.find({ userId: u.uid }).lean(),
          CustomerApplianceModel.find({ userId: u.uid }).lean(),
          CouponModel.find({ isActive: true }).lean(),
          WarrantyClaimModel.find({ customerId: u.uid }).sort({ createdAt: -1 }).lean(),
          SupportTicketModel.find({ userId: u.uid }).sort({ createdAt: -1 }).lean(),
          NotificationModel.find({ $or: [{ role: 'customer' }, { role: 'all' }] })
            .sort({ at: -1 })
            .limit(30)
            .lean(),
        ]);
    } else if (u.role === 'technician') {
      const techId = u.technicianId || '__none__';
      [bookings, offers, payouts, notifications] = await Promise.all([
        BookingModel.find({ technicianId: techId }).sort({ createdAt: -1 }).lean(),
        DispatchOfferModel.find({ technicianId: techId, status: 'pending' })
          .sort({ sentAt: -1 })
          .lean(),
        PayoutRequestModel.find({ payeeId: techId }).sort({ requestedAt: -1 }).lean(),
        NotificationModel.find({ $or: [{ role: 'technician' }, { role: 'all' }] })
          .sort({ at: -1 })
          .limit(30)
          .lean(),
      ]);
    } else if (u.role === 'shop') {
      const shopId = u.shopId || '__none__';
      const myShop = (shops as any[]).find((s) => s.id === shopId);
      const staffIds = new Set<string>(myShop?.staffIds || []);
      for (const t of technicians as any[]) {
        if (t.shopId === shopId) staffIds.add(t.id);
      }
      [bookings, shopParts, payouts, notifications] = await Promise.all([
        BookingModel.find({
          $or: [{ shopId }, { technicianId: { $in: Array.from(staffIds) } }],
        })
          .sort({ createdAt: -1 })
          .lean(),
        ShopPartModel.find({ shopId }).lean(),
        PayoutRequestModel.find({ payeeId: shopId }).sort({ requestedAt: -1 }).lean(),
        NotificationModel.find({ $or: [{ role: 'shop' }, { role: 'all' }] })
          .sort({ at: -1 })
          .limit(30)
          .lean(),
      ]);
    }

    res.json({
      bookings,
      offers,
      addresses,
      appliances,
      coupons,
      payouts,
      warrantyClaims,
      tickets,
      notifications,
      auditLogs,
      shopParts,
      pendingVerifications,
      platformSettings,
      techOnlineOverrides,
      techAreaOverrides,
      techPriceOverrides,
      shopExtraStaff,
      hiddenReviewIds,
      reviewReplies,
      servicePriceLimits,
      users: usersList,
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Failed to load workspace data.' });
  }
});

// ==================== BOOKINGS & DISPATCH ====================
app.post('/api/ops/bookings', requireAuth(), async (req: AuthedRequest, res) => {
  try {
    const u = req.authUser!;
    const payload = req.body ?? {};
    if (!payload.address || typeof payload.address !== 'object' || !payload.address.areaId) {
      res.status(400).json({ error: 'Please choose a service address with an area.' });
      return;
    }
    const [services, areas, technicians, settingsDoc] = await Promise.all([
      ServiceModel.find().lean(),
      AreaModel.find().lean(),
      TechnicianModel.find().lean(),
      PlatformSettingsModel.findOne({ key: 'global' }).lean(),
    ]);

    const service = (services as any[]).find((s) => s.id === payload.serviceId) ?? (services as any[])[0];
    const visitFee = service.visitFee;
    const baseLabor = Math.max(0, service.basePrice - visitFee);
    const coupon = payload.couponCode
      ? await CouponModel.findOne({ code: String(payload.couponCode).trim().toUpperCase() }).lean()
      : null;

    const pricing = calculateBookingTotals({
      visitFee,
      labor: baseLabor,
      parts: [],
      coupon: coupon as any,
      taxRate: (settingsDoc as any)?.taxRate ?? 0,
    });

    const nowIso = new Date().toISOString();
    const id = `BK-${Math.floor(26200 + Math.random() * 70000)}`;
    const otpStart = String(Math.floor(1000 + Math.random() * 9000));
    const otpEnd = String(Math.floor(1000 + Math.random() * 9000));

    let booking: any = {
      id,
      customerId: u.uid,
      customerName: String(payload.customerName || u.name),
      customerPhone: String(payload.customerPhone || u.phone),
      technicianId: payload.mode === 'direct' ? payload.technicianId : undefined,
      shopId: payload.shopId,
      serviceId: service.id,
      applianceLabel: String(payload.applianceLabel || service.name).trim(),
      problem: String(payload.problem || `${service.name} requested`).trim(),
      address: payload.address,
      mode: payload.mode || 'auto',
      type: payload.type || 'instant',
      scheduledAt: payload.scheduledAt || nowIso,
      status: 'CREATED' as BookingStatus,
      timeline: [{ status: 'CREATED' as BookingStatus, at: nowIso, by: u.name }],
      pricing,
      quoteStatus: 'none',
      payment: { method: payload.paymentMethod || 'cod', status: 'pending' },
      otpStart,
      otpEnd,
      dispatchWave: 1,
      createdAt: nowIso,
      messages: [],
    };

    booking = transitionBookingStatus(
      booking,
      'SEARCHING',
      'Dispatch Engine',
      booking.mode === 'direct'
        ? 'Direct request sent to chosen provider.'
        : 'Wave 1 offers sent to nearby verified technicians.',
      nowIso,
    );

    const newOffers: any[] = [];
    const offerTimeoutSec = (settingsDoc as any)?.offerTimeoutSec ?? 90;

    if (booking.mode === 'direct' && booking.technicianId) {
      newOffers.push({
        id: `offer-${Date.now()}`,
        bookingId: booking.id,
        technicianId: booking.technicianId,
        serviceId: service.id,
        areaId: booking.address.areaId,
        distanceKm: 1.8,
        visitFee,
        wave: 1,
        sentAt: nowIso,
        expiresAt: new Date(Date.now() + offerTimeoutSec * 1000).toISOString(),
        status: 'pending',
      });
    } else if (booking.mode === 'auto') {
      const areasById = Object.fromEntries((areas as any[]).map((a) => [a.id, a]));
      const ranked = rankTechniciansForDispatch({
        technicians: technicians as any[],
        areasById,
        serviceId: service.id,
        areaId: booking.address.areaId,
        targetCoords: { lat: booking.address.lat, lng: booking.address.lng },
        radiusKm: (settingsDoc as any)?.searchRadiusKm ?? 8,
      });

      const topMatches = ranked.slice(0, 3);
      if (topMatches.length === 0) {
        booking = transitionBookingStatus(
          booking,
          'NO_TECH_FOUND',
          'Dispatch Engine',
          'No online technician in range — escalated to Admin Dispatch.',
          nowIso,
        );
      } else {
        topMatches.forEach((cand, idx) => {
          newOffers.push({
            id: `offer-${Date.now()}-${idx}`,
            bookingId: booking.id,
            technicianId: cand.technician.id,
            serviceId: service.id,
            areaId: booking.address.areaId,
            distanceKm: cand.distanceKm,
            visitFee,
            wave: 1,
            sentAt: nowIso,
            expiresAt: new Date(Date.now() + offerTimeoutSec * 1000).toISOString(),
            status: 'pending',
          });
        });
      }
    }

    await BookingModel.create(booking);
    if (newOffers.length > 0) {
      await DispatchOfferModel.insertMany(newOffers);
    }
    if (pricing.couponCode) {
      await CouponModel.updateOne({ code: pricing.couponCode }, { $inc: { usedCount: 1 } });
    }
    await addNotification(
      booking.shopId ? 'shop' : 'technician',
      `New Booking ${booking.id}`,
      `${service.name} requested in ${booking.address.label}.`,
      'dispatch',
    );

    res.status(201).json({ booking, offers: newOffers });
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Could not create booking.' });
  }
});

app.post('/api/ops/offers/:id/accept', requireAuth(['technician', 'admin']), async (req: AuthedRequest, res) => {
  try {
    const offer = await DispatchOfferModel.findOne({ id: req.params.id }).lean();
    if (!offer || (offer as any).status !== 'pending') {
      res.status(404).json({ error: 'Offer is no longer available.' });
      return;
    }
    if (
      req.authUser!.role === 'technician' &&
      (offer as any).technicianId !== req.authUser!.technicianId
    ) {
      res.status(403).json({ error: 'This offer was sent to a different technician.' });
      return;
    }
    const techName = req.body?.technicianName || req.authUser!.name;
    const booking = await BookingModel.findOne({ id: (offer as any).bookingId }).lean();
    if (!booking || !canTransitionStatus((booking as any).status, 'ASSIGNED')) {
      res.status(400).json({ error: 'Booking cannot be assigned anymore.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const updatedBooking = transitionBookingStatus(
      booking as any,
      'ASSIGNED',
      techName,
      'Offer accepted by technician.',
      nowIso,
    );
    updatedBooking.technicianId = (offer as any).technicianId;
    updatedBooking.etaMinutes = Math.max(12, Math.round((offer as any).distanceKm * 6 + 10));

    await BookingModel.updateOne({ id: updatedBooking.id }, { $set: updatedBooking });
    await DispatchOfferModel.updateOne({ id: req.params.id }, { $set: { status: 'accepted' } });
    await DispatchOfferModel.updateMany(
      { bookingId: updatedBooking.id, id: { $ne: req.params.id }, status: 'pending' },
      { $set: { status: 'expired' } },
    );
    await addNotification(
      'customer',
      `Technician Assigned (${updatedBooking.id})`,
      `${techName} accepted your booking and is preparing to visit.`,
      'booking',
    );

    res.json({ booking: updatedBooking });
  } catch (err) {
    console.error('Accept offer error:', err);
    res.status(500).json({ error: 'Failed to accept offer.' });
  }
});

app.post('/api/ops/offers/:id/decline', requireAuth(['technician', 'admin']), async (req: AuthedRequest, res) => {
  const filter: Record<string, string> = { id: req.params.id };
  if (req.authUser!.role === 'technician') filter.technicianId = req.authUser!.technicianId ?? '';
  await DispatchOfferModel.updateOne(filter, { $set: { status: 'declined' } });
  res.json({ ok: true });
});

app.patch('/api/ops/bookings/:id/status', requireAuth(), async (req: AuthedRequest, res) => {
  try {
    const { nextStatus, note } = req.body ?? {};
    const booking = await loadAccessibleBooking(req, res);
    if (!booking) return;
    if (!canTransitionStatus((booking as any).status, nextStatus)) {
      res.status(400).json({ error: `Invalid transition from ${(booking as any).status} to ${nextStatus}.` });
      return;
    }
    const updated = transitionBookingStatus(booking as any, nextStatus, req.authUser!.name, note);
    if (nextStatus === 'COMPLETED') {
      const svc = await ServiceModel.findOne({ id: (booking as any).serviceId }).lean();
      const days = (svc as any)?.warrantyDays ?? 30;
      updated.warrantyUntil = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
    }
    await BookingModel.updateOne({ id: updated.id }, { $set: updated });
    await addNotification(
      'customer',
      `Status Update: ${updated.id}`,
      `${req.authUser!.name} updated your job to ${String(nextStatus).replace(/_/g, ' ')}.`,
      'booking',
    );
    res.json({ booking: updated });
  } catch (err) {
    console.error('Advance status error:', err);
    res.status(500).json({ error: 'Failed to update booking status.' });
  }
});

app.post('/api/ops/bookings/:id/quote', requireAuth(['technician', 'shop', 'admin']), async (req: AuthedRequest, res) => {
  try {
    const { labor = 0, parts = [] } = req.body ?? {};
    const booking = await loadAccessibleBooking(req, res);
    if (!booking) return;
    const settingsDoc = await PlatformSettingsModel.findOne({ key: 'global' }).lean();
    const coupon = (booking as any).pricing?.couponCode
      ? await CouponModel.findOne({ code: (booking as any).pricing.couponCode }).lean()
      : null;

    const pricing = calculateBookingTotals({
      visitFee: (booking as any).pricing?.visitFee ?? 300,
      labor: Number(labor) || 0,
      parts,
      coupon: coupon as any,
      taxRate: (settingsDoc as any)?.taxRate ?? 0,
    });

    const nextBooking = canTransitionStatus((booking as any).status, 'QUOTE_SENT')
      ? transitionBookingStatus(
        booking as any,
        'QUOTE_SENT',
        req.authUser!.name,
        `Itemized quote sent: ৳${pricing.total.toLocaleString('en-US')}`,
      )
      : { ...(booking as any) };

    nextBooking.pricing = pricing;
    nextBooking.quoteStatus = 'sent';

    await BookingModel.updateOne({ id: nextBooking.id }, { $set: nextBooking });
    await addNotification(
      'customer',
      `Quote Ready (${nextBooking.id})`,
      `${req.authUser!.name} submitted a quote for ৳${pricing.total.toLocaleString('en-US')}.`,
      'quote',
    );
    res.json({ booking: nextBooking });
  } catch (err) {
    console.error('Send quote error:', err);
    res.status(500).json({ error: 'Failed to send quote.' });
  }
});

app.post('/api/ops/bookings/:id/quote/approve', requireAuth(['customer', 'admin']), async (req: AuthedRequest, res) => {
  try {
    const booking = await loadAccessibleBooking(req, res);
    if (!booking) return;
    if (!canTransitionStatus((booking as any).status, 'QUOTE_APPROVED')) {
      res.status(400).json({ error: 'Quote cannot be approved right now.' });
      return;
    }
    const next = transitionBookingStatus(
      booking as any,
      'QUOTE_APPROVED',
      req.authUser!.name,
      'Customer approved quote in-app.',
    );
    next.quoteStatus = 'approved';
    await BookingModel.updateOne({ id: next.id }, { $set: next });
    await addNotification(
      'technician',
      `Quote Approved (${next.id})`,
      `${req.authUser!.name} approved the quote. You can proceed with repair.`,
      'quote',
    );
    res.json({ booking: next });
  } catch (err) {
    console.error('Approve quote error:', err);
    res.status(500).json({ error: 'Failed to approve quote.' });
  }
});

app.post('/api/ops/bookings/:id/pay', requireAuth(['customer', 'admin']), async (req: AuthedRequest, res) => {
  try {
    const method = req.body?.method || 'bkash';
    const booking = await loadAccessibleBooking(req, res);
    if (!booking) return;
    let next: any = { ...(booking as any) };
    if (canTransitionStatus(next.status, 'PAID')) {
      next = transitionBookingStatus(
        next,
        'PAID',
        req.authUser!.name,
        `Paid via ${String(method).toUpperCase()}`,
      );
    }
    next.payment = {
      method,
      status: 'paid',
      trxId: method === 'cod' ? undefined : `HF${Math.floor(1000000 + Math.random() * 8999999)}`,
    };
    await BookingModel.updateOne({ id: next.id }, { $set: next });
    res.json({ booking: next });
  } catch (err) {
    console.error('Pay booking error:', err);
    res.status(500).json({ error: 'Failed to record payment.' });
  }
});

app.post('/api/ops/bookings/:id/cancel', requireAuth(), async (req: AuthedRequest, res) => {
  try {
    const booking = await loadAccessibleBooking(req, res);
    if (!booking) return;
    if (!canTransitionStatus((booking as any).status, 'CANCELLED')) {
      res.status(400).json({ error: 'Booking cannot be cancelled.' });
      return;
    }
    const next = transitionBookingStatus(
      booking as any,
      'CANCELLED',
      req.authUser!.name,
      req.body?.reason || 'Cancelled by user.',
    );
    await BookingModel.updateOne({ id: next.id }, { $set: next });
    await DispatchOfferModel.updateMany(
      { bookingId: next.id, status: 'pending' },
      { $set: { status: 'expired' } },
    );
    res.json({ booking: next });
  } catch (err) {
    console.error('Cancel booking error:', err);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

app.post('/api/ops/bookings/:id/messages', requireAuth(), async (req: AuthedRequest, res) => {
  try {
    const text = String(req.body?.text || '').trim();
    if (!text) {
      res.status(400).json({ error: 'Message text required.' });
      return;
    }
    if (text.length > 2000) {
      res.status(400).json({ error: 'Message is too long (max 2000 characters).' });
      return;
    }
    if (!(await loadAccessibleBooking(req, res))) return;
    const msg = {
      id: `msg-${Date.now()}`,
      senderId: req.authUser!.uid,
      senderName: req.authUser!.name,
      senderRole: req.authUser!.role,
      text,
      at: new Date().toISOString(),
    };
    const updated = await BookingModel.findOneAndUpdate(
      { id: req.params.id },
      { $push: { messages: msg } },
      { new: true },
    ).lean();
    res.json({ booking: updated, message: msg });
  } catch (err) {
    console.error('Chat message error:', err);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

// ==================== CUSTOMER HOME & SUPPORT ====================
app.post('/api/ops/addresses', requireAuth(), async (req: AuthedRequest, res) => {
  const doc = await CustomerAddressModel.create({
    ...req.body,
    id: `addr-${Date.now()}`,
    userId: req.authUser!.uid,
  });
  res.status(201).json({ address: doc });
});

app.delete('/api/ops/addresses/:id', requireAuth(), async (req: AuthedRequest, res) => {
  await CustomerAddressModel.deleteOne({ id: req.params.id, userId: req.authUser!.uid });
  res.json({ ok: true });
});

app.post('/api/ops/appliances', requireAuth(), async (req: AuthedRequest, res) => {
  const doc = await CustomerApplianceModel.create({
    ...req.body,
    id: `app-${Date.now()}`,
    userId: req.authUser!.uid,
  });
  res.status(201).json({ appliance: doc });
});

app.patch('/api/ops/appliances/:id/amc', requireAuth(), async (req: AuthedRequest, res) => {
  const appDoc = await CustomerApplianceModel.findOne({
    id: req.params.id,
    userId: req.authUser!.uid,
  });
  if (!appDoc) {
    res.status(404).json({ error: 'Appliance not found.' });
    return;
  }
  appDoc.amcActive = !appDoc.amcActive;
  await appDoc.save();
  res.json({ appliance: appDoc });
});

app.post('/api/ops/warranty-claims', requireAuth(), async (req: AuthedRequest, res) => {
  const doc = await WarrantyClaimModel.create({
    ...req.body,
    id: `WC-${Date.now().toString(36).toUpperCase()}`,
    customerId: req.authUser!.uid,
    customerName: req.authUser!.name,
    status: 'open',
    createdAt: new Date().toISOString(),
  });
  await addNotification(
    'admin',
    `New Warranty Claim (${req.body.bookingId})`,
    `${req.authUser!.name} requested a free warranty revisit.`,
    'system',
  );
  res.status(201).json({ claim: doc });
});

app.post('/api/ops/tickets', requireAuth(), async (req: AuthedRequest, res) => {
  const doc = await SupportTicketModel.create({
    ...req.body,
    id: `TK-${Date.now().toString(36).toUpperCase()}`,
    userId: req.authUser!.uid,
    userName: req.authUser!.name,
    userRole: req.authUser!.role,
    status: 'open',
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ ticket: doc });
});

// ==================== TECHNICIAN & SHOP ====================
app.post('/api/ops/payouts', requireAuth(['technician', 'shop', 'admin']), async (req: AuthedRequest, res) => {
  const u = req.authUser!;
  const amount = Number(req.body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    res.status(400).json({ error: 'Enter a valid payout amount.' });
    return;
  }
  // Non-admins can only request payouts to themselves.
  const payeeOverride =
    u.role === 'technician'
      ? { payeeId: u.technicianId, payeeType: 'technician' }
      : u.role === 'shop'
        ? { payeeId: u.shopId, payeeType: 'shop' }
        : {};
  const doc = await PayoutRequestModel.create({
    ...req.body,
    ...payeeOverride,
    amount,
    id: `PO-${Date.now().toString(36).toUpperCase()}`,
    status: 'pending',
    requestedAt: new Date().toISOString(),
  });
  await addNotification(
    'admin',
    `Payout Requested by ${req.body.payeeName}`,
    `৳${Number(req.body.amount || 0).toLocaleString('en-US')} via ${String(req.body.method || '').toUpperCase()}.`,
    'payout',
  );
  res.status(201).json({ payout: doc });
});

app.patch('/api/ops/technician/online', requireAuth(['technician', 'admin']), async (req: AuthedRequest, res) => {
  const techId = resolveTechId(req);
  if (!techId) {
    res.status(400).json({ error: 'No technician profile linked to this account.' });
    return;
  }
  const isOnline = Boolean(req.body?.isOnline);
  await TechnicianModel.updateOne({ id: techId }, { $set: { isOnline } });
  res.json({ techId, isOnline });
});

app.patch('/api/ops/technician/areas', requireAuth(['technician', 'admin']), async (req: AuthedRequest, res) => {
  const techId = resolveTechId(req);
  if (!techId) {
    res.status(400).json({ error: 'No technician profile linked to this account.' });
    return;
  }
  const areaIds = Array.isArray(req.body?.areaIds) ? req.body.areaIds : [];
  await TechnicianModel.updateOne({ id: techId }, { $set: { areaIds } });
  res.json({ techId, areaIds });
});

app.patch('/api/ops/technician/price', requireAuth(['technician', 'admin']), async (req: AuthedRequest, res) => {
  const techId = resolveTechId(req);
  if (!techId) {
    res.status(400).json({ error: 'No technician profile linked to this account.' });
    return;
  }
  const { serviceId, price } = req.body ?? {};
  await TechnicianModel.updateOne(
    { id: techId },
    { $set: { [`priceOverrides.${serviceId}`]: Number(price) } },
  );
  res.json({ techId, serviceId, price: Number(price) });
});

app.post('/api/ops/shop/assign', requireAuth(['shop', 'admin']), async (req: AuthedRequest, res) => {
  const { bookingId, technicianId } = req.body ?? {};
  const tech = await TechnicianModel.findOne({ id: technicianId }).lean();
  const booking = await BookingModel.findOne({ id: bookingId }).lean();
  if (!booking) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  if (!(await canAccessBooking(req.authUser!, booking))) {
    res.status(403).json({ error: 'This booking does not belong to your shop.' });
    return;
  }
  const staffName = (tech as any)?.name ?? technicianId;
  const next = canTransitionStatus((booking as any).status, 'ASSIGNED')
    ? transitionBookingStatus(
      booking as any,
      'ASSIGNED',
      req.authUser!.name,
      `Assigned to staff technician ${staffName}.`,
    )
    : { ...(booking as any) };
  next.technicianId = technicianId;
  next.etaMinutes = 20;

  await BookingModel.updateOne({ id: next.id }, { $set: next });
  await DispatchOfferModel.updateMany(
    { bookingId: next.id, status: 'pending' },
    { $set: { status: 'accepted' } },
  );
  await addNotification(
    'customer',
    `Shop Assigned Technician (${next.id})`,
    `${req.authUser!.name} assigned ${staffName} to your booking.`,
    'booking',
  );
  res.json({ booking: next });
});

app.post('/api/ops/shop/parts', requireAuth(['shop', 'admin']), async (req: AuthedRequest, res) => {
  const doc = await ShopPartModel.create({
    ...req.body,
    id: `sp-${Date.now()}`,
    shopId: resolveShopId(req),
  });
  res.status(201).json({ part: doc });
});

app.patch('/api/ops/shop/parts/:id', requireAuth(['shop', 'admin']), async (req: AuthedRequest, res) => {
  const part = await ShopPartModel.findOne({ id: req.params.id });
  if (!part || (req.authUser!.role === 'shop' && (part as any).shopId !== req.authUser!.shopId)) {
    res.status(404).json({ error: 'Part not found.' });
    return;
  }
  part.stock = Math.max(0, (part.stock ?? 0) + Number(req.body?.delta || 0));
  await part.save();
  res.json({ part });
});

app.post('/api/ops/shop/staff', requireAuth(['shop', 'admin']), async (req: AuthedRequest, res) => {
  const shopId = resolveShopId(req);
  if (!shopId) {
    res.status(400).json({ error: 'No shop linked to this account.' });
    return;
  }
  const member = {
    id: `staff-${Date.now()}`,
    name: String(req.body?.name || ''),
    phone: String(req.body?.phone || ''),
    specialty: String(req.body?.specialty || ''),
    active: true,
  };
  await ShopModel.updateOne({ id: shopId }, { $push: { extraStaff: member } });
  res.status(201).json({ member });
});

app.patch('/api/ops/shop/staff/:staffId/toggle', requireAuth(['shop', 'admin']), async (req: AuthedRequest, res) => {
  const shopId = resolveShopId(req);
  if (!shopId) {
    res.status(400).json({ error: 'No shop linked to this account.' });
    return;
  }
  const shop = await ShopModel.findOne({ id: shopId });
  if (!shop) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }
  const extra = (shop as any).extraStaff || [];
  (shop as any).extraStaff = extra.map((m: any) =>
    m.id === req.params.staffId ? { ...m, active: !m.active } : m,
  );
  shop.markModified('extraStaff');
  await shop.save();
  res.json({ extraStaff: (shop as any).extraStaff });
});

app.post('/api/ops/reviews/:id/reply', requireAuth(['shop', 'technician', 'admin']), async (req: AuthedRequest, res) => {
  const u = req.authUser!;
  const reply = String(req.body?.replyText || '').trim().slice(0, 1000);
  const review = await ReviewModel.findOne({ id: req.params.id }).lean();
  if (!review) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  const r = review as any;
  const ownsReview =
    u.role === 'admin' ||
    (u.role === 'technician' && Boolean(u.technicianId) && r.technicianId === u.technicianId) ||
    (u.role === 'shop' &&
      Boolean(u.shopId) &&
      (r.shopId === u.shopId ||
        (r.technicianId && (await getShopStaffIds(u.shopId!)).has(r.technicianId))));
  if (!ownsReview) {
    res.status(403).json({ error: 'You can only reply to reviews of your own profile.' });
    return;
  }
  await ReviewModel.updateOne({ id: req.params.id }, { $set: { reply } });
  res.json({ ok: true });
});

// ==================== ADMIN OPS ONLY ====================
app.post('/api/ops/admin/assign', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const { bookingId, technicianId } = req.body ?? {};
  const tech = await TechnicianModel.findOne({ id: technicianId }).lean();
  const booking = await BookingModel.findOne({ id: bookingId }).lean();
  if (!tech || !booking) {
    res.status(404).json({ error: 'Booking or technician not found.' });
    return;
  }
  const next = canTransitionStatus((booking as any).status, 'ASSIGNED')
    ? transitionBookingStatus(
      booking as any,
      'ASSIGNED',
      req.authUser!.name,
      `Manually assigned to ${(tech as any).name}.`,
    )
    : {
      ...(booking as any),
      timeline: [
        ...((booking as any).timeline || []),
        {
          status: 'ASSIGNED',
          at: new Date().toISOString(),
          by: req.authUser!.name,
          note: `Reassigned to ${(tech as any).name}.`,
        },
      ],
    };
  next.technicianId = (tech as any).id;
  next.shopId = (tech as any).shopId ?? next.shopId;
  next.etaMinutes = 25;

  await BookingModel.updateOne({ id: next.id }, { $set: next });
  await DispatchOfferModel.updateMany(
    { bookingId: next.id, status: 'pending' },
    { $set: { status: 'expired' } },
  );
  await addAuditLog(
    req.authUser!.name,
    'admin',
    'MANUAL_ASSIGN',
    next.id,
    `Assigned ${next.id} to ${(tech as any).name} (${(tech as any).id}).`,
  );
  await addNotification(
    'technician',
    `Assigned by Ops: ${next.id}`,
    `Admin assigned you to ${next.id}. Check Active Jobs.`,
    'dispatch',
  );
  res.json({ booking: next });
});

app.patch('/api/ops/admin/verifications/:id', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const decision = req.body?.decision === 'approved' ? 'approved' : 'rejected';
  const ver = await PendingVerificationModel.findOneAndUpdate(
    { id: req.params.id },
    { $set: { status: decision } },
    { new: true },
  ).lean();

  if (ver && decision === 'approved' && (ver as any).entityId) {
    if ((ver as any).entityType === 'technician') {
      await TechnicianModel.updateOne({ id: (ver as any).entityId }, { $set: { isVerified: true } });
    } else if ((ver as any).entityType === 'shop') {
      await ShopModel.updateOne({ id: (ver as any).entityId }, { $set: { isVerified: true } });
    }
  }

  await addAuditLog(
    req.authUser!.name,
    'admin',
    decision === 'approved' ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED',
    (ver as any)?.name ?? req.params.id,
    `${decision.toUpperCase()} onboarding documents (${(ver as any)?.documentLabel ?? ''}).`,
  );
  res.json({ verification: ver });
});

app.patch('/api/ops/admin/settings', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const allowed = [
    'commissionRate',
    'searchRadiusKm',
    'offerTimeoutSec',
    'maxWaves',
    'taxRate',
    'surgeEnabled',
    'surgeMultiplier',
  ] as const;
  const patch: Record<string, number | boolean> = {};
  for (const key of allowed) {
    const value = req.body?.[key];
    if (value === undefined) continue;
    patch[key] = key === 'surgeEnabled' ? Boolean(value) : Number(value);
    if (typeof patch[key] === 'number' && !Number.isFinite(patch[key])) {
      res.status(400).json({ error: `Invalid value for ${key}.` });
      return;
    }
  }
  const updated = await PlatformSettingsModel.findOneAndUpdate(
    { key: 'global' },
    { $set: patch },
    { new: true, upsert: true },
  ).lean();
  await addAuditLog(
    req.authUser!.name,
    'admin',
    'PLATFORM_SETTINGS_UPDATED',
    'Global Settings',
    `Updated ${Object.keys(patch).join(', ')}.`,
  );
  res.json({ platformSettings: updated });
});

app.patch('/api/ops/admin/service-limits/:serviceId', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const { minPrice, maxPrice, visitFee } = req.body ?? {};
  await ServiceModel.updateOne(
    { id: req.params.serviceId },
    { $set: { minPrice: Number(minPrice), maxPrice: Number(maxPrice), visitFee: Number(visitFee) } },
  );
  await addAuditLog(
    req.authUser!.name,
    'admin',
    'SERVICE_RATE_UPDATED',
    req.params.serviceId,
    `Range ৳${minPrice}–৳${maxPrice}, visit fee ৳${visitFee}.`,
  );
  res.json({ ok: true });
});

app.patch('/api/ops/admin/payouts/:id', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const status = req.body?.status || 'paid';
  const payout = await PayoutRequestModel.findOneAndUpdate(
    { id: req.params.id },
    { $set: { status } },
    { new: true },
  ).lean();
  await addAuditLog(
    req.authUser!.name,
    'admin',
    'PAYOUT_STATUS_CHANGED',
    req.params.id,
    `Set payout ${req.params.id} to ${status}.`,
  );
  res.json({ payout });
});

app.patch('/api/ops/admin/warranty-claims/:id', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const status = req.body?.status || 'resolved';
  const claim = await WarrantyClaimModel.findOneAndUpdate(
    { id: req.params.id },
    { $set: { status } },
    { new: true },
  ).lean();
  await addAuditLog(
    req.authUser!.name,
    'admin',
    'WARRANTY_UPDATED',
    req.params.id,
    `Updated warranty claim status to ${status}.`,
  );
  res.json({ claim });
});

app.patch('/api/ops/admin/tickets/:id/resolve', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const ticket = await SupportTicketModel.findOneAndUpdate(
    { id: req.params.id },
    { $set: { status: 'resolved' } },
    { new: true },
  ).lean();
  await addAuditLog(
    req.authUser!.name,
    'admin',
    'TICKET_RESOLVED',
    req.params.id,
    'Marked customer support ticket as resolved.',
  );
  res.json({ ticket });
});

app.post('/api/ops/admin/coupons', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const coupon = await CouponModel.create({
    ...req.body,
    id: `cpn-${Date.now()}`,
    code: String(req.body?.code || '').trim().toUpperCase(),
    usedCount: 0,
  });
  await addAuditLog(
    req.authUser!.name,
    'admin',
    'COUPON_CREATED',
    coupon.code,
    `Created ${coupon.code}.`,
  );
  res.status(201).json({ coupon });
});

app.patch('/api/ops/admin/coupons/:id/toggle', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const coupon = await CouponModel.findOne({ id: req.params.id });
  if (!coupon) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  coupon.isActive = !coupon.isActive;
  await coupon.save();
  await addAuditLog(
    req.authUser!.name,
    'admin',
    'COUPON_TOGGLED',
    coupon.code,
    `Set coupon active state to ${coupon.isActive}.`,
  );
  res.json({ coupon });
});

app.patch('/api/ops/admin/reviews/:id/toggle-hide', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const rev = await ReviewModel.findOne({ id: req.params.id });
  if (!rev) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  rev.hidden = !rev.hidden;
  await rev.save();
  await addAuditLog(
    req.authUser!.name,
    'admin',
    rev.hidden ? 'REVIEW_HIDDEN' : 'REVIEW_RESTORED',
    req.params.id,
    rev.hidden ? 'Hid review from public profile.' : 'Restored review visibility.',
  );
  res.json({ hidden: rev.hidden });
});

app.patch('/api/ops/admin/technicians/:id/toggle-verify', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  const tech = await TechnicianModel.findOne({ id: req.params.id });
  if (!tech) {
    res.status(404).json({ error: 'Technician not found.' });
    return;
  }
  tech.isVerified = !tech.isVerified;
  await tech.save();
  await addAuditLog(
    req.authUser!.name,
    'admin',
    tech.isVerified ? 'TECH_VERIFIED' : 'TECH_UNVERIFIED',
    tech.name || tech.id,
    `${tech.isVerified ? 'Verified' : 'Unverified'} technician ${tech.id}.`,
  );
  res.json({ isVerified: tech.isVerified });
});

app.patch('/api/ops/admin/users/:uid', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  try {
    const { name, phone, areaId, photoUrl } = req.body ?? {};
    const patch: Record<string, string> = {};
    if (name && String(name).trim()) {
      patch.name = String(name).trim();
      patch.nameBn = String(name).trim();
    }
    if (phone && String(phone).trim()) patch.phone = normalizePhone(String(phone));
    if (areaId && String(areaId).trim()) patch.areaId = String(areaId).trim();
    if (typeof photoUrl === 'string') patch.photoUrl = photoUrl.trim();

    const updated = await UserModel.findOneAndUpdate(
      { uid: req.params.uid },
      { $set: patch },
      { new: true },
    ).lean();

    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if ((updated as any).technicianId) {
      const techPatch: Record<string, string> = {};
      if (patch.name) {
        techPatch.name = patch.name;
        techPatch.nameBn = patch.name;
      }
      if (typeof patch.photoUrl === 'string') techPatch.photoUrl = patch.photoUrl;
      if (Object.keys(techPatch).length > 0) {
        await TechnicianModel.updateOne({ id: (updated as any).technicianId }, { $set: techPatch });
      }
    }

    await addAuditLog(
      req.authUser!.name,
      'admin',
      'USER_PROFILE_UPDATED',
      (updated as any).name,
      `Updated profile for ${(updated as any).uid}.`,
    );
    res.json({ user: sanitizeUser(updated as Record<string, any>) });
  } catch (err) {
    console.error('Admin update user error:', err);
    res.status(500).json({ error: 'Could not update user profile.' });
  }
});

app.patch('/api/ops/admin/technicians/:id', requireAuth(['admin']), async (req: AuthedRequest, res) => {
  try {
    const { name, photoUrl, specialty } = req.body ?? {};
    const techPatch: Record<string, string> = {};
    if (name && String(name).trim()) {
      techPatch.name = String(name).trim();
      techPatch.nameBn = String(name).trim();
    }
    if (typeof photoUrl === 'string') techPatch.photoUrl = photoUrl.trim();
    if (specialty && String(specialty).trim()) techPatch.specialty = String(specialty).trim();

    const updatedTech = await TechnicianModel.findOneAndUpdate(
      { id: req.params.id },
      { $set: techPatch },
      { new: true },
    ).lean();

    if (!updatedTech) {
      res.status(404).json({ error: 'Technician not found.' });
      return;
    }

    const userPatch: Record<string, string> = {};
    if (techPatch.name) {
      userPatch.name = techPatch.name;
      userPatch.nameBn = techPatch.name;
    }
    if (typeof techPatch.photoUrl === 'string') userPatch.photoUrl = techPatch.photoUrl;
    if (Object.keys(userPatch).length > 0) {
      await UserModel.updateMany({ technicianId: req.params.id }, { $set: userPatch });
    }

    await addAuditLog(
      req.authUser!.name,
      'admin',
      'TECH_PROFILE_UPDATED',
      (updatedTech as any).name || req.params.id,
      `Updated technician profile ${req.params.id}.`,
    );
    res.json({ technician: updatedTech });
  } catch (err) {
    console.error('Admin update technician error:', err);
    res.status(500).json({ error: 'Could not update technician.' });
  }
});

app.post('/api/ops/admin/reset-demo', requireAuth(['admin']), async (_req, res) => {
  await seedDatabaseIfEmpty(true);
  res.json({ ok: true });
});

app.post('/api/ops/notifications/read', requireAuth(), async (req: AuthedRequest, res) => {
  const role = req.authUser!.role;
  await NotificationModel.updateMany(
    { $or: [{ role }, { role: 'all' }] },
    { $set: { read: true } },
  );
  res.json({ ok: true });
});

// Unknown API routes get a JSON 404 instead of falling through to the SPA.
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Central JSON error handler (also catches errors forwarded by wrapAsync).
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON body.' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Upload is too large. Please use a smaller image (under 4 MB).' });
    return;
  }
  if (err?.code === 11000) {
    res.status(409).json({ error: 'That record already exists. Please try again.' });
    return;
  }
  console.error('Unhandled API error:', err);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  }
});

// Serve the production frontend when running as a standalone Node server (not on Vercel).
const distDir = path.resolve(process.cwd(), 'dist');
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const globalCache = globalThis as unknown as {
  __homefixDbReady?: Promise<void>;
};

/** Connects to MongoDB once per process (re-used across warm serverless invocations). */
export async function ensureDbReady(): Promise<void> {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Add it in your environment variables (Vercel → Settings → Environment Variables).');
  }
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET is missing. Add a long random value in your environment variables before going live.');
  }
  if (!globalCache.__homefixDbReady) {
    globalCache.__homefixDbReady = (async () => {
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(MONGODB_URI, {
          serverSelectionTimeoutMS: 8000,
          maxPoolSize: 10,
        });
        console.log('Connected to MongoDB');
      }
      await seedDatabaseIfEmpty(false);
    })().catch((err) => {
      globalCache.__homefixDbReady = undefined;
      throw err;
    });
  }
  return globalCache.__homefixDbReady;
}

export { app };

async function startServer() {
  if (!process.env.JWT_SECRET) {
    console.warn('JWT_SECRET is not set: using an insecure local development secret.');
  }
  await ensureDbReady();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HomeFix API server listening on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start HomeFix backend:', err);
    process.exit(1);
  });
}
