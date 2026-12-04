import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  calculateBookingTotals,
  canTransitionStatus,
  haversineDistanceKm,
  rankTechniciansForDispatch,
  transitionBookingStatus,
} from './bookingEngine';
import { AREAS, SERVICES, TECHNICIANS } from '../data/seedData';
import { SEED_BOOKINGS, SEED_OFFERS, SEED_WARRANTY_CLAIMS } from '../data/dashboardSeed';
import type { Booking, Coupon } from '../types/dashboard';

const sampleBooking: Booking = {
  id: 'BK-9001',
  customerId: 'user-customer',
  customerName: 'Tasnim Rahman',
  customerPhone: '+8801711223344',
  serviceId: 'ac-repair',
  applianceLabel: 'Gree 1.5 Ton Inverter AC',
  problem: 'Not cooling properly after power cut',
  address: {
    label: 'Home',
    line: 'House 22, Road 9/A, Dhanmondi',
    areaId: 'dhanmondi',
    lat: 23.7461,
    lng: 90.3742,
  },
  mode: 'auto',
  type: 'scheduled',
  scheduledAt: '2026-12-01T10:00:00.000Z',
  status: 'CREATED',
  timeline: [{ status: 'CREATED', at: '2026-11-28T09:00:00.000Z', by: 'Customer' }],
  pricing: {
    visitFee: 300,
    labor: 800,
    parts: [],
    discount: 0,
    tax: 0,
    total: 1100,
  },
  quoteStatus: 'none',
  payment: { method: 'cod', status: 'pending' },
  otpStart: '4821',
  otpEnd: '9104',
  dispatchWave: 1,
  createdAt: '2026-11-28T09:00:00.000Z',
  messages: [],
};

test('booking state machine allows valid path and rejects illegal jumps', () => {
  assert.equal(canTransitionStatus('CREATED', 'SEARCHING'), true);
  assert.equal(canTransitionStatus('SEARCHING', 'ASSIGNED'), true);
  assert.equal(canTransitionStatus('CREATED', 'COMPLETED'), false);
  assert.equal(canTransitionStatus('CANCELLED', 'ASSIGNED'), false);

  const searching = transitionBookingStatus(sampleBooking, 'SEARCHING', 'System', 'Wave 1 sent');
  assert.equal(searching.status, 'SEARCHING');
  assert.equal(searching.timeline.length, 2);

  assert.throws(() => {
    transitionBookingStatus(sampleBooking, 'PAID', 'Customer');
  }, /Invalid booking transition/);
});

test('calculateBookingTotals applies valid fixed and percent coupons and respects minOrder', () => {
  const fixedCoupon: Coupon = {
    id: 'c1',
    code: 'DHAKA150',
    type: 'fixed',
    value: 150,
    minOrder: 800,
    expiresAt: '2027-12-31T23:59:59.000Z',
    usageLimit: 100,
    usedCount: 10,
    isActive: true,
    description: 'BDT 150 off',
  };

  const result = calculateBookingTotals({
    visitFee: 300,
    labor: 900,
    parts: [{ id: 'p1', label: 'Capacitor 45uF', kind: 'part', qty: 1, unitPrice: 450 }],
    coupon: fixedCoupon,
    taxRate: 0,
    now: new Date('2026-11-28T12:00:00.000Z'),
  });

  assert.equal(result.discount, 150);
  assert.equal(result.couponCode, 'DHAKA150');
  assert.equal(result.total, 1500);

  const belowMin = calculateBookingTotals({
    visitFee: 300,
    labor: 200,
    parts: [],
    coupon: fixedCoupon,
    now: new Date('2026-11-28T12:00:00.000Z'),
  });
  assert.equal(belowMin.discount, 0);
  assert.equal(belowMin.total, 500);
});

test('rankTechniciansForDispatch scores nearby online verified technicians highest', () => {
  const areasById = Object.fromEntries(AREAS.map((a) => [a.id, a]));
  const gulshan = areasById['gulshan'];
  const ranked = rankTechniciansForDispatch({
    technicians: TECHNICIANS,
    areasById,
    serviceId: 'ac-repair',
    areaId: 'gulshan',
    targetCoords: { lat: gulshan.lat, lng: gulshan.lng },
    radiusKm: 10,
  });

  assert.ok(ranked.length > 0);
  assert.ok(ranked.every((c) => c.technician.isOnline && c.technician.isVerified));
  assert.ok(ranked.every((c) => c.technician.serviceIds.includes('ac-repair')));
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(ranked[i - 1].score >= ranked[i].score);
  }
});

test('haversineDistanceKm calculates realistic Dhaka distance', () => {
  const gulshan = AREAS.find((a) => a.id === 'gulshan')!;
  const dhanmondi = AREAS.find((a) => a.id === 'dhanmondi')!;
  const km = haversineDistanceKm(gulshan, dhanmondi);
  assert.ok(km > 3 && km < 10, `Expected 3-10 km between Gulshan and Dhanmondi, got ${km}`);
});

test('Google Calendar URL and ICS export contain booking reference and location', () => {
  const url = buildGoogleCalendarUrl(sampleBooking, 'AC Repair & Servicing');
  assert.ok(url.startsWith('https://calendar.google.com/calendar/render?'));
  assert.ok(url.includes('BK-9001'));

  const ics = buildIcsContent(sampleBooking, 'AC Repair & Servicing');
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('UID:BK-9001@homefixdhaka.com'));
  assert.ok(ics.includes('Dhanmondi'));
});

test('all seeded bookings, offers, and warranty claims reference valid SERVICES IDs', () => {
  const validServiceIds = new Set(SERVICES.map((s) => s.id));
  for (const b of SEED_BOOKINGS) {
    assert.ok(validServiceIds.has(b.serviceId), `Booking ${b.id} has unknown serviceId: ${b.serviceId}`);
  }
  for (const o of SEED_OFFERS) {
    assert.ok(validServiceIds.has(o.serviceId), `Offer ${o.id} has unknown serviceId: ${o.serviceId}`);
  }
  for (const w of SEED_WARRANTY_CLAIMS) {
    assert.ok(validServiceIds.has(w.serviceId), `Warranty ${w.id} has unknown serviceId: ${w.serviceId}`);
  }
});
