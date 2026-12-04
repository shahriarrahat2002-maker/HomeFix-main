import bcrypt from 'bcryptjs';
import {
  AREAS,
  REVIEWS,
  SERVICES,
  SHOPS,
  TECHNICIANS,
} from '../src/data/seedData.js';
import {
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_ACCOUNTS,
  SEED_ADDRESSES,
  SEED_APPLIANCES,
  SEED_AUDIT_LOGS,
  SEED_BOOKINGS,
  SEED_COUPONS,
  SEED_NOTIFICATIONS,
  SEED_OFFERS,
  SEED_PAYOUTS,
  SEED_PENDING_VERIFICATIONS,
  SEED_SHOP_PARTS,
  SEED_TICKETS,
  SEED_WARRANTY_CLAIMS,
} from '../src/data/dashboardSeed.js';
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
  SupportTicketModel,
  TechnicianModel,
  UserModel,
  WarrantyClaimModel,
} from './models.js';

/** Inserts `docs` only when the collection is empty. */
async function seedIfEmpty(model: any, docs: unknown[]): Promise<void> {
  if (docs.length === 0) return;
  if ((await model.estimatedDocumentCount()) === 0) {
    try {
      await model.insertMany(docs, { ordered: false });
    } catch (err: any) {
      // Two cold starts can race to seed; duplicate-key errors are harmless here.
      if (err?.code !== 11000 && !err?.writeErrors?.every?.((e: any) => e?.code === 11000)) throw err;
    }
  }
}

/**
 * Idempotent bootstrap run on every cold start. Collection checks run in parallel
 * and passwords are only hashed when an account actually needs creating, so a
 * warm, already-seeded database costs a handful of cheap count queries.
 */
export async function seedDatabaseIfEmpty(forceResetOperational = false): Promise<void> {
  await Promise.all([
    seedIfEmpty(ServiceModel, SERVICES),
    seedIfEmpty(AreaModel, AREAS),
    seedIfEmpty(TechnicianModel, TECHNICIANS),
    seedIfEmpty(ShopModel, SHOPS.map((s) => ({ ...s, extraStaff: [] }))),
    seedIfEmpty(ReviewModel, REVIEWS.map((r) => ({ ...r, hidden: false }))),
  ]);

  // Ensure demo users + an admin account exist
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@homefixdhaka.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';

  if ((await UserModel.estimatedDocumentCount()) === 0) {
    const [demoPasswordHash, adminPasswordHash] = await Promise.all([
      bcrypt.hash('Demo@1234', 10),
      bcrypt.hash(adminPassword, 10),
    ]);
    const userDocs = DEMO_ACCOUNTS.map((acc) => ({
      uid: acc.uid,
      name: acc.name,
      nameBn: acc.nameBn,
      email: acc.role === 'admin' ? adminEmail : acc.email.toLowerCase(),
      phone: acc.phone,
      passwordHash: acc.role === 'admin' ? adminPasswordHash : demoPasswordHash,
      role: acc.role,
      areaId: acc.areaId,
      photoUrl: acc.photoUrl,
      technicianId: acc.technicianId,
      shopId: acc.shopId,
      walletBalance: acc.walletBalance,
      referralCode: acc.referralCode,
    }));
    await UserModel.insertMany(userDocs);
  } else if (!(await UserModel.exists({ role: 'admin' }))) {
    await UserModel.create({
      uid: 'user-admin',
      name: 'Nusrat Jahan',
      nameBn: 'নুসরাত জাহান',
      email: adminEmail,
      phone: '+8801911000001',
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: 'admin',
      areaId: 'banani',
      walletBalance: 0,
      referralCode: 'HFADMIN',
    });
  }

  if (forceResetOperational) {
    await Promise.all([
      BookingModel.deleteMany({}),
      DispatchOfferModel.deleteMany({}),
      CustomerAddressModel.deleteMany({}),
      CustomerApplianceModel.deleteMany({}),
      CouponModel.deleteMany({}),
      PayoutRequestModel.deleteMany({}),
      WarrantyClaimModel.deleteMany({}),
      SupportTicketModel.deleteMany({}),
      NotificationModel.deleteMany({}),
      AuditLogModel.deleteMany({}),
      ShopPartModel.deleteMany({}),
      PendingVerificationModel.deleteMany({}),
      PlatformSettingsModel.deleteMany({}),
    ]);
  }

  await Promise.all([
    seedIfEmpty(PlatformSettingsModel, [{ key: 'global', ...DEFAULT_PLATFORM_SETTINGS }]),
    seedIfEmpty(BookingModel, SEED_BOOKINGS),
    seedIfEmpty(DispatchOfferModel, SEED_OFFERS),
    seedIfEmpty(CustomerAddressModel, SEED_ADDRESSES),
    seedIfEmpty(CustomerApplianceModel, SEED_APPLIANCES),
    seedIfEmpty(CouponModel, SEED_COUPONS),
    seedIfEmpty(PayoutRequestModel, SEED_PAYOUTS),
    seedIfEmpty(WarrantyClaimModel, SEED_WARRANTY_CLAIMS),
    seedIfEmpty(SupportTicketModel, SEED_TICKETS),
    seedIfEmpty(NotificationModel, SEED_NOTIFICATIONS),
    seedIfEmpty(AuditLogModel, SEED_AUDIT_LOGS),
    seedIfEmpty(ShopPartModel, SEED_SHOP_PARTS),
    seedIfEmpty(PendingVerificationModel, SEED_PENDING_VERIFICATIONS),
  ]);
}
