import type { UserRole } from './models';

export type BookingStatus =
  | 'CREATED'
  | 'SEARCHING'
  | 'ASSIGNED'
  | 'EN_ROUTE'
  | 'ARRIVED'
  | 'DIAGNOSING'
  | 'QUOTE_SENT'
  | 'QUOTE_APPROVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'PAID'
  | 'REVIEWED'
  | 'CANCELLED'
  | 'NO_TECH_FOUND'
  | 'DISPUTED'
  | 'WARRANTY_REVISIT';

export type BookingMode = 'direct' | 'auto';
export type BookingType = 'instant' | 'scheduled';
export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'card' | 'wallet';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';

export interface DemoAccount {
  uid: string;
  name: string;
  nameBn: string;
  phone: string;
  email: string;
  role: UserRole;
  areaId: string;
  photoUrl?: string;
  technicianId?: string;
  shopId?: string;
  walletBalance: number;
  referralCode: string;
}

export interface CustomerAddress {
  id: string;
  userId: string;
  label: string;
  line: string;
  areaId: string;
  lat: number;
  lng: number;
  notes?: string;
  isDefault?: boolean;
}

export interface BookingTimelineItem {
  status: BookingStatus;
  at: string;
  by: string;
  note?: string;
}

export interface QuoteLineItem {
  id: string;
  label: string;
  kind: 'labor' | 'part';
  qty: number;
  unitPrice: number;
}

export interface BookingPricing {
  visitFee: number;
  labor: number;
  parts: QuoteLineItem[];
  discount: number;
  tax: number;
  total: number;
  couponCode?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  at: string;
}

export interface Booking {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  technicianId?: string;
  shopId?: string;
  serviceId: string;
  applianceLabel: string;
  problem: string;
  address: {
    label: string;
    line: string;
    areaId: string;
    lat: number;
    lng: number;
    notes?: string;
  };
  mode: BookingMode;
  type: BookingType;
  scheduledAt: string;
  status: BookingStatus;
  timeline: BookingTimelineItem[];
  pricing: BookingPricing;
  quoteStatus?: 'none' | 'sent' | 'approved' | 'rejected';
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
    trxId?: string;
  };
  otpStart: string;
  otpEnd: string;
  etaMinutes?: number;
  dispatchWave: number;
  createdAt: string;
  messages: ChatMessage[];
  reviewed?: boolean;
  warrantyUntil?: string;
}

export interface DispatchOffer {
  id: string;
  bookingId: string;
  technicianId: string;
  serviceId: string;
  areaId: string;
  distanceKm: number;
  visitFee: number;
  wave: number;
  sentAt: string;
  expiresAt: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
}

export interface CustomerAppliance {
  id: string;
  userId: string;
  type: string;
  brand: string;
  model: string;
  installDate: string;
  lastServiceAt: string;
  nextServiceAt: string;
  amcActive: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'fixed' | 'percent';
  value: number;
  minOrder: number;
  expiresAt: string;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  description: string;
}

export interface PayoutRequest {
  id: string;
  payeeId: string;
  payeeName: string;
  payeeType: 'technician' | 'shop';
  period: string;
  amount: number;
  method: 'bkash' | 'nagad' | 'bank';
  accountMask: string;
  status: 'pending' | 'approved' | 'paid';
  requestedAt: string;
}

export interface WarrantyClaim {
  id: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  serviceId: string;
  reason: string;
  status: 'open' | 'revisit_scheduled' | 'resolved';
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  bookingId?: string;
  category: 'Billing' | 'Service Quality' | 'App Issue' | 'Dispute' | 'Account';
  subject: string;
  message: string;
  status: 'open' | 'in_review' | 'resolved';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  role: UserRole | 'all';
  title: string;
  body: string;
  type: 'booking' | 'dispatch' | 'quote' | 'payout' | 'system';
  read: boolean;
  at: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  detail: string;
  at: string;
}

export interface ShopPartItem {
  id: string;
  shopId: string;
  name: string;
  sku: string;
  unitPrice: number;
  stock: number;
  category: string;
}

export interface PendingVerification {
  id: string;
  entityType: 'technician' | 'shop';
  name: string;
  phone: string;
  areaId: string;
  specialty: string;
  documentLabel: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PlatformSettings {
  commissionRate: number;
  searchRadiusKm: number;
  offerTimeoutSec: number;
  maxWaves: number;
  taxRate: number;
  surgeEnabled: boolean;
  surgeMultiplier: number;
}

export interface ReviewModerationRecord {
  reviewId: string;
  hidden: boolean;
  flaggedReason?: string;
}
