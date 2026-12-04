import type {
  Booking,
  BookingPricing,
  BookingStatus,
  Coupon,
  QuoteLineItem,
} from '../types/dashboard';
import type { Area, Technician } from '../types/models';

/**
 * Valid status transitions matching HomeFix Product Specification §6.
 */
export const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  CREATED: ['SEARCHING', 'ASSIGNED', 'CANCELLED'],
  SEARCHING: ['ASSIGNED', 'NO_TECH_FOUND', 'CANCELLED'],
  NO_TECH_FOUND: ['ASSIGNED', 'SEARCHING', 'CANCELLED'],
  ASSIGNED: ['EN_ROUTE', 'CANCELLED', 'SEARCHING'],
  EN_ROUTE: ['ARRIVED', 'CANCELLED'],
  ARRIVED: ['DIAGNOSING', 'CANCELLED'],
  DIAGNOSING: ['QUOTE_SENT', 'IN_PROGRESS', 'CANCELLED'],
  QUOTE_SENT: ['QUOTE_APPROVED', 'DIAGNOSING', 'CANCELLED'],
  QUOTE_APPROVED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'DISPUTED'],
  COMPLETED: ['PAID', 'DISPUTED', 'WARRANTY_REVISIT'],
  PAID: ['REVIEWED', 'DISPUTED', 'WARRANTY_REVISIT'],
  REVIEWED: ['WARRANTY_REVISIT', 'DISPUTED'],
  DISPUTED: ['COMPLETED', 'PAID', 'CANCELLED'],
  WARRANTY_REVISIT: ['ASSIGNED', 'IN_PROGRESS', 'COMPLETED'],
  CANCELLED: [],
};

export function canTransitionStatus(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function transitionBookingStatus(
  booking: Booking,
  nextStatus: BookingStatus,
  actorLabel: string,
  note?: string,
  nowIso: string = new Date().toISOString(),
): Booking {
  if (!canTransitionStatus(booking.status, nextStatus)) {
    throw new Error(`Invalid booking transition from ${booking.status} to ${nextStatus}`);
  }
  return {
    ...booking,
    status: nextStatus,
    timeline: [
      ...booking.timeline,
      {
        status: nextStatus,
        at: nowIso,
        by: actorLabel,
        note,
      },
    ],
  };
}

export interface CalculatePricingInput {
  visitFee: number;
  labor: number;
  parts: QuoteLineItem[];
  coupon?: Coupon | null;
  taxRate?: number;
  now?: Date;
}

export function calculateBookingTotals(input: CalculatePricingInput): BookingPricing {
  const visitFee = Math.max(0, Math.round(input.visitFee));
  const labor = Math.max(0, Math.round(input.labor));
  const partsSubtotal = input.parts.reduce(
    (sum, item) => sum + Math.max(0, item.qty) * Math.max(0, Math.round(item.unitPrice)),
    0,
  );
  const subtotal = visitFee + labor + partsSubtotal;

  let discount = 0;
  let appliedCode: string | undefined;

  if (input.coupon && input.coupon.isActive) {
    const now = input.now ?? new Date();
    const expired = new Date(input.coupon.expiresAt).getTime() < now.getTime();
    const exhausted = input.coupon.usedCount >= input.coupon.usageLimit;
    const meetsMin = subtotal >= input.coupon.minOrder;

    if (!expired && !exhausted && meetsMin) {
      if (input.coupon.type === 'fixed') {
        discount = Math.min(subtotal, Math.round(input.coupon.value));
      } else {
        discount = Math.min(subtotal, Math.round((subtotal * input.coupon.value) / 100));
      }
      appliedCode = input.coupon.code;
    }
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const taxRate = input.taxRate ?? 0;
  const tax = Math.round((afterDiscount * taxRate) / 100);
  const total = afterDiscount + tax;

  return {
    visitFee,
    labor,
    parts: input.parts,
    discount,
    tax,
    total,
    couponCode: appliedCode,
  };
}

/**
 * Great-circle Haversine distance in kilometers between two coordinates.
 */
export function haversineDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Number((2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))).toFixed(2));
}

export interface ScoredDispatchCandidate {
  technician: Technician;
  distanceKm: number;
  score: number;
}

/**
 * Instant dispatch scoring matching HomeFix Product Specification §6:
 * Proximity 35%, Rating 25%, Acceptance Rate 15%, Completion Rate 10%, Skill Match 10%, Fairness 5%.
 */
export function rankTechniciansForDispatch(params: {
  technicians: Technician[];
  areasById: Record<string, Area>;
  serviceId: string;
  areaId: string;
  targetCoords: { lat: number; lng: number };
  radiusKm?: number;
  jobsTodayByTech?: Record<string, number>;
}): ScoredDispatchCandidate[] {
  const maxRadius = params.radiusKm ?? 8;
  const jobsToday = params.jobsTodayByTech ?? {};

  const candidates: ScoredDispatchCandidate[] = [];

  for (const tech of params.technicians) {
    if (!tech.isOnline || !tech.isVerified) continue;
    if (!tech.serviceIds.includes(params.serviceId)) continue;

    const primaryArea = params.areasById[tech.primaryAreaId];
    const techCoords = primaryArea
      ? { lat: primaryArea.lat, lng: primaryArea.lng }
      : { lat: 23.7808, lng: 90.4071 };

    const distanceKm = haversineDistanceKm(techCoords, params.targetCoords);
    const coversArea = tech.areaIds.includes(params.areaId);
    if (!coversArea && distanceKm > maxRadius) continue;

    const proximityScore = Math.max(0, 1 - distanceKm / Math.max(maxRadius, 1));
    const ratingScore = Math.min(1, Math.max(0, (tech.rating - 3) / 2));
    const acceptanceScore = Math.min(1, Math.max(0, tech.acceptanceRate / 100));
    const completionScore = Math.min(1, Math.max(0, tech.completionRate / 100));
    const skillScore = coversArea ? 1 : 0.7;
    const todayLoad = jobsToday[tech.id] ?? 0;
    const fairnessScore = Math.max(0, 1 - todayLoad * 0.25);

    const weighted =
      proximityScore * 0.35 +
      ratingScore * 0.25 +
      acceptanceScore * 0.15 +
      completionScore * 0.1 +
      skillScore * 0.1 +
      fairnessScore * 0.05;

    candidates.push({
      technician: tech,
      distanceKm,
      score: Number((weighted * 100).toFixed(1)),
    });
  }

  return candidates.sort((a, b) => b.score - a.score || a.distanceKm - b.distanceKm);
}

/**
 * Stage 1 Google Calendar link generator (no OAuth required, Product Spec §8).
 */
export function buildGoogleCalendarUrl(booking: Booking, serviceName: string): string {
  const start = new Date(booking.scheduledAt);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + 90 * 60 * 1000);

  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `HomeFix: ${serviceName} (${booking.id})`,
    dates: `${fmt(safeStart)}/${fmt(end)}`,
    details: `${booking.problem}\nBooking ID: ${booking.id}\nEstimated Total: BDT ${booking.pricing.total}`,
    location: `${booking.address.line}, Dhaka`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(booking: Booking, serviceName: string): string {
  const start = new Date(booking.scheduledAt);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + 90 * 60 * 1000);

  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');

  const escapeText = (val: string) =>
    val.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HomeFix Dhaka//Booking Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${booking.id}@homefixdhaka.com`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(safeStart)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escapeText(`HomeFix: ${serviceName}`)}`,
    `DESCRIPTION:${escapeText(`${booking.problem} (Ref: ${booking.id}, Total: BDT ${booking.pricing.total})`)}`,
    `LOCATION:${escapeText(`${booking.address.line}, Dhaka`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function formatStatusLabel(status: BookingStatus): string {
  const labels: Record<BookingStatus, string> = {
    CREATED: 'Created',
    SEARCHING: 'Finding Technician',
    NO_TECH_FOUND: 'Needs Manual Dispatch',
    ASSIGNED: 'Technician Assigned',
    EN_ROUTE: 'En Route',
    ARRIVED: 'Arrived',
    DIAGNOSING: 'Diagnosing',
    QUOTE_SENT: 'Quote Sent',
    QUOTE_APPROVED: 'Quote Approved',
    IN_PROGRESS: 'Work In Progress',
    COMPLETED: 'Completed',
    PAID: 'Paid',
    REVIEWED: 'Reviewed',
    CANCELLED: 'Cancelled',
    DISPUTED: 'Disputed',
    WARRANTY_REVISIT: 'Warranty Revisit',
  };
  return labels[status];
}
