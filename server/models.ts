import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    uid: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    nameBn: { type: String, default: '' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'technician', 'shop', 'admin'], required: true },
    areaId: { type: String, default: 'dhanmondi' },
    photoUrl: String,
    technicianId: String,
    shopId: String,
    walletBalance: { type: Number, default: 150 },
    referralCode: { type: String, default: '' },
  },
  { timestamps: true },
);

const ServiceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    name: String,
    nameBn: String,
    category: String,
    categoryBn: String,
    icon: String,
    description: String,
    descriptionBn: String,
    basePrice: Number,
    minPrice: Number,
    maxPrice: Number,
    visitFee: Number,
    warrantyDays: Number,
    slaMinutes: Number,
    popular: Boolean,
    faqs: { type: [Schema.Types.Mixed], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const AreaSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    name: String,
    nameBn: String,
    zone: String,
    lat: Number,
    lng: Number,
    description: String,
    descriptionBn: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const TechnicianSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: String,
    nameBn: String,
    shopId: String,
    photoUrl: String,
    specialty: String,
    specialtyBn: String,
    tagline: String,
    taglineBn: String,
    bio: String,
    bioBn: String,
    experienceYears: Number,
    skills: { type: [String], default: [] },
    serviceIds: { type: [String], default: [] },
    areaIds: { type: [String], default: [] },
    primaryAreaId: String,
    isOnline: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    rating: { type: Number, default: 4.8 },
    ratingCount: { type: Number, default: 1 },
    jobsCompleted: { type: Number, default: 0 },
    acceptanceRate: { type: Number, default: 95 },
    completionRate: { type: Number, default: 98 },
    responseMinutes: { type: Number, default: 15 },
    priceLevel: { type: Number, default: 2 },
    tier: { type: String, default: 'Bronze' },
    badges: { type: [String], default: [] },
    certifications: { type: [String], default: [] },
    priceOverrides: { type: Schema.Types.Mixed, default: {} },
    languages: { type: [String], default: ['Bangla', 'English'] },
    availabilityHours: { type: String, default: '9:00 AM – 9:00 PM' },
    portfolio: { type: [Schema.Types.Mixed], default: [] },
    featured: Boolean,
  },
  { timestamps: true },
);

const ShopSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    name: String,
    nameBn: String,
    coverUrl: String,
    tagline: String,
    taglineBn: String,
    about: String,
    aboutBn: String,
    areaIds: { type: [String], default: [] },
    primaryAreaId: String,
    address: String,
    isVerified: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: true },
    rating: { type: Number, default: 4.7 },
    ratingCount: { type: Number, default: 1 },
    jobsCompleted: { type: Number, default: 0 },
    responseMinutes: { type: Number, default: 15 },
    priceLevel: { type: Number, default: 2 },
    staffIds: { type: [String], default: [] },
    serviceIds: { type: [String], default: [] },
    establishedYear: Number,
    hours: String,
    featured: Boolean,
    extraStaff: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true },
);

const ReviewSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    bookingId: String,
    customerName: String,
    customerArea: String,
    technicianId: String,
    shopId: String,
    serviceId: String,
    rating: Number,
    tags: { type: [String], default: [] },
    comment: String,
    reply: String,
    createdAt: String,
    verifiedBooking: Boolean,
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const BookingSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: String,
    customerPhone: String,
    technicianId: { type: String, index: true },
    shopId: { type: String, index: true },
    serviceId: String,
    applianceLabel: String,
    problem: String,
    address: Schema.Types.Mixed,
    mode: String,
    type: String,
    scheduledAt: String,
    status: { type: String, index: true },
    timeline: { type: [Schema.Types.Mixed], default: [] },
    pricing: Schema.Types.Mixed,
    quoteStatus: String,
    payment: Schema.Types.Mixed,
    otpStart: String,
    otpEnd: String,
    etaMinutes: Number,
    dispatchWave: Number,
    createdAt: String,
    messages: { type: [Schema.Types.Mixed], default: [] },
    reviewed: Boolean,
    warrantyUntil: String,
  },
  { timestamps: true },
);

const DispatchOfferSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    bookingId: { type: String, index: true },
    technicianId: { type: String, index: true },
    serviceId: String,
    areaId: String,
    distanceKm: Number,
    visitFee: Number,
    wave: Number,
    sentAt: String,
    expiresAt: String,
    status: { type: String, index: true },
  },
  { timestamps: true },
);

const CustomerAddressSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    label: String,
    line: String,
    areaId: String,
    lat: Number,
    lng: Number,
    notes: String,
    isDefault: Boolean,
  },
  { timestamps: true },
);

const CustomerApplianceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    type: String,
    brand: String,
    model: String,
    installDate: String,
    lastServiceAt: String,
    nextServiceAt: String,
    amcActive: Boolean,
  },
  { timestamps: true },
);

const CouponSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    type: String,
    value: Number,
    minOrder: Number,
    expiresAt: String,
    usageLimit: Number,
    usedCount: Number,
    isActive: Boolean,
    description: String,
  },
  { timestamps: true },
);

const PayoutRequestSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    payeeId: { type: String, index: true },
    payeeName: String,
    payeeType: String,
    period: String,
    amount: Number,
    method: String,
    accountMask: String,
    status: String,
    requestedAt: String,
  },
  { timestamps: true },
);

const WarrantyClaimSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    bookingId: String,
    customerId: { type: String, index: true },
    customerName: String,
    serviceId: String,
    reason: String,
    status: String,
    createdAt: String,
  },
  { timestamps: true },
);

const SupportTicketSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, index: true },
    userName: String,
    userRole: String,
    bookingId: String,
    category: String,
    subject: String,
    message: String,
    status: String,
    createdAt: String,
  },
  { timestamps: true },
);

const NotificationItemSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    role: String,
    userId: String,
    title: String,
    body: String,
    type: String,
    read: { type: Boolean, default: false },
    at: String,
  },
  { timestamps: true },
);

const AuditLogEntrySchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    actorName: String,
    actorRole: String,
    action: String,
    target: String,
    detail: String,
    at: String,
  },
  { timestamps: true },
);

const ShopPartItemSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    shopId: { type: String, index: true },
    name: String,
    sku: String,
    unitPrice: Number,
    stock: Number,
    category: String,
  },
  { timestamps: true },
);

const PendingVerificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    entityType: String,
    entityId: String,
    name: String,
    phone: String,
    areaId: String,
    specialty: String,
    documentLabel: String,
    submittedAt: String,
    status: String,
  },
  { timestamps: true },
);

const PlatformSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    commissionRate: Number,
    searchRadiusKm: Number,
    offerTimeoutSec: Number,
    maxWaves: Number,
    taxRate: Number,
    surgeEnabled: Boolean,
    surgeMultiplier: Number,
  },
  { timestamps: true },
);

const SubmissionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    type: String,
    createdAt: String,
    payload: Schema.Types.Mixed,
  },
  { timestamps: true },
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const ServiceModel = mongoose.models.Service || mongoose.model('Service', ServiceSchema);
export const AreaModel = mongoose.models.Area || mongoose.model('Area', AreaSchema);
export const TechnicianModel =
  mongoose.models.Technician || mongoose.model('Technician', TechnicianSchema);
export const ShopModel = mongoose.models.Shop || mongoose.model('Shop', ShopSchema);
export const ReviewModel = mongoose.models.Review || mongoose.model('Review', ReviewSchema);
export const BookingModel = mongoose.models.Booking || mongoose.model('Booking', BookingSchema);
export const DispatchOfferModel =
  mongoose.models.DispatchOffer || mongoose.model('DispatchOffer', DispatchOfferSchema);
export const CustomerAddressModel =
  mongoose.models.CustomerAddress || mongoose.model('CustomerAddress', CustomerAddressSchema);
export const CustomerApplianceModel =
  mongoose.models.CustomerAppliance ||
  mongoose.model('CustomerAppliance', CustomerApplianceSchema);
export const CouponModel = mongoose.models.Coupon || mongoose.model('Coupon', CouponSchema);
export const PayoutRequestModel =
  mongoose.models.PayoutRequest || mongoose.model('PayoutRequest', PayoutRequestSchema);
export const WarrantyClaimModel =
  mongoose.models.WarrantyClaim || mongoose.model('WarrantyClaim', WarrantyClaimSchema);
export const SupportTicketModel =
  mongoose.models.SupportTicket || mongoose.model('SupportTicket', SupportTicketSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', NotificationItemSchema);
export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogEntrySchema);
export const ShopPartModel =
  mongoose.models.ShopPart || mongoose.model('ShopPart', ShopPartItemSchema);
export const PendingVerificationModel =
  mongoose.models.PendingVerification ||
  mongoose.model('PendingVerification', PendingVerificationSchema);
export const PlatformSettingsModel =
  mongoose.models.PlatformSettings ||
  mongoose.model('PlatformSettings', PlatformSettingsSchema);
export const SubmissionModel =
  mongoose.models.Submission || mongoose.model('Submission', SubmissionSchema);
