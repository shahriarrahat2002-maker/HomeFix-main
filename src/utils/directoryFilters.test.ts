import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRatingBreakdown,
  filterAndSortListings,
  formatBDT,
  getPriceLevelSymbol,
  paginateItems,
  validateBdPhone,
} from './directoryFilters';
import type { DirectoryListingItem, ExploreFilters, Review } from '../types/models';

const sampleListings: DirectoryListingItem[] = [
  {
    kind: 'technician',
    id: 'tech-1',
    slugOrId: 'tech-1',
    name: 'Kamrul Hasan',
    nameBn: 'কামরুল হাসান',
    photoUrl: '',
    specialty: 'AC Repair & Servicing',
    specialtyBn: 'এসি রিপেয়ার ও সার্ভিসিং',
    tagline: 'Inverter AC cooling specialist in Dhanmondi',
    taglineBn: 'ধানমন্ডিতে ইনভার্টার এসি বিশেষজ্ঞ',
    primaryAreaId: 'dhanmondi',
    areaIds: ['dhanmondi', 'lalmatia'],
    serviceIds: ['ac-repair', 'ac-gas'],
    rating: 4.9,
    ratingCount: 120,
    jobsCompleted: 310,
    responseMinutes: 12,
    priceLevel: 2,
    isVerified: true,
    isOnline: true,
    tier: 'Gold',
    startingPrice: 700,
  },
  {
    kind: 'technician',
    id: 'tech-2',
    slugOrId: 'tech-2',
    name: 'Rafiqul Islam',
    nameBn: 'রফিকুল ইসলাম',
    photoUrl: '',
    specialty: 'Plumbing',
    specialtyBn: 'প্লাম্বিং',
    tagline: 'Quick pipe leak and geyser fittings',
    taglineBn: 'দ্রুত পাইপ লিক ও গিজার ফিটিং',
    primaryAreaId: 'mirpur',
    areaIds: ['mirpur', 'uttara'],
    serviceIds: ['plumbing', 'geyser'],
    rating: 4.4,
    ratingCount: 45,
    jobsCompleted: 98,
    responseMinutes: 25,
    priceLevel: 1,
    isVerified: false,
    isOnline: false,
    tier: 'Bronze',
    startingPrice: 400,
  },
  {
    kind: 'shop',
    id: 'shop-1',
    slugOrId: 'dhaka-cool-air',
    name: 'Dhaka Cool Air Care',
    nameBn: 'ঢাকা কুল এয়ার কেয়ার',
    photoUrl: '',
    specialty: 'Verified Repair Shop',
    specialtyBn: 'ভেরিফায়েড রিপেয়ার শপ',
    tagline: '6-technician AC & fridge center in Gulshan',
    taglineBn: 'গুলশানে ৬ জন টেকনিশিয়ানের এসি ও ফ্রিজ সেন্টার',
    primaryAreaId: 'gulshan',
    areaIds: ['gulshan', 'banani', 'dhanmondi'],
    serviceIds: ['ac-repair', 'fridge'],
    rating: 4.8,
    ratingCount: 210,
    jobsCompleted: 640,
    responseMinutes: 10,
    priceLevel: 3,
    isVerified: true,
    isOnline: true,
    staffCount: 6,
    startingPrice: 900,
  },
];

const defaultFilters: ExploreFilters = {
  query: '',
  serviceId: '',
  areaId: '',
  minRating: 0,
  priceLevel: 0,
  onlineOnly: false,
  verifiedOnly: false,
  entityType: 'all',
  sort: 'rating',
};

test('formatBDT and getPriceLevelSymbol format Dhaka currency accurately', () => {
  assert.equal(formatBDT(1250), '৳1,250');
  assert.equal(formatBDT(0), '৳0');
  assert.equal(getPriceLevelSymbol(1), '৳');
  assert.equal(getPriceLevelSymbol(2), '৳৳');
  assert.equal(getPriceLevelSymbol(3), '৳৳৳');
});

test('filterAndSortListings filters by service, area, verified, online, and entityType', () => {
  const acInDhanmondi = filterAndSortListings(sampleListings, {
    ...defaultFilters,
    serviceId: 'ac-repair',
    areaId: 'dhanmondi',
  });
  assert.equal(acInDhanmondi.length, 2);
  assert.equal(acInDhanmondi[0].id, 'tech-1');

  const shopsOnly = filterAndSortListings(sampleListings, {
    ...defaultFilters,
    entityType: 'shop',
  });
  assert.equal(shopsOnly.length, 1);
  assert.equal(shopsOnly[0].id, 'shop-1');

  const onlineVerified = filterAndSortListings(sampleListings, {
    ...defaultFilters,
    onlineOnly: true,
    verifiedOnly: true,
  });
  assert.equal(onlineVerified.length, 2);
  assert.ok(onlineVerified.every((item) => item.isOnline && item.isVerified));
});

test('filterAndSortListings sorts by price, response time, and jobs completed', () => {
  const byPriceAsc = filterAndSortListings(sampleListings, {
    ...defaultFilters,
    sort: 'price_asc',
  });
  assert.deepEqual(
    byPriceAsc.map((i) => i.id),
    ['tech-2', 'tech-1', 'shop-1'],
  );

  const byFastest = filterAndSortListings(sampleListings, {
    ...defaultFilters,
    sort: 'response',
  });
  assert.deepEqual(
    byFastest.map((i) => i.id),
    ['shop-1', 'tech-1', 'tech-2'],
  );

  const byJobs = filterAndSortListings(sampleListings, {
    ...defaultFilters,
    sort: 'jobs',
  });
  assert.deepEqual(
    byJobs.map((i) => i.id),
    ['shop-1', 'tech-1', 'tech-2'],
  );
});

test('paginateItems clamps page numbers safely', () => {
  const page1 = paginateItems([1, 2, 3, 4, 5], 1, 2);
  assert.deepEqual(page1.items, [1, 2]);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.safePage, 1);

  const overflow = paginateItems([1, 2, 3, 4, 5], 99, 2);
  assert.deepEqual(overflow.items, [5]);
  assert.equal(overflow.safePage, 3);
});

test('computeRatingBreakdown calculates star distribution percentages', () => {
  const reviews: Review[] = [
    {
      id: 'r1',
      bookingId: 'b1',
      customerName: 'A',
      customerArea: 'Dhanmondi',
      serviceId: 'ac-repair',
      rating: 5,
      tags: ['On time'],
      comment: 'Great',
      createdAt: '2026-10-01',
      verifiedBooking: true,
    },
    {
      id: 'r2',
      bookingId: 'b2',
      customerName: 'B',
      customerArea: 'Mirpur',
      serviceId: 'ac-repair',
      rating: 5,
      tags: ['Polite'],
      comment: 'Solid',
      createdAt: '2026-10-02',
      verifiedBooking: true,
    },
    {
      id: 'r3',
      bookingId: 'b3',
      customerName: 'C',
      customerArea: 'Uttara',
      serviceId: 'ac-repair',
      rating: 4,
      tags: ['Clean work'],
      comment: 'Good',
      createdAt: '2026-10-03',
      verifiedBooking: true,
    },
    {
      id: 'r4',
      bookingId: 'b4',
      customerName: 'D',
      customerArea: 'Banani',
      serviceId: 'ac-repair',
      rating: 3,
      tags: ['Fair price'],
      comment: 'Okay',
      createdAt: '2026-10-04',
      verifiedBooking: true,
    },
  ];
  const breakdown = computeRatingBreakdown(reviews);
  assert.equal(breakdown[0].stars, 5);
  assert.equal(breakdown[0].percentage, 50);
  assert.equal(breakdown[1].stars, 4);
  assert.equal(breakdown[1].percentage, 25);
  assert.equal(breakdown[2].stars, 3);
  assert.equal(breakdown[2].percentage, 25);
});

test('validateBdPhone validates Bangladesh mobile formats', () => {
  assert.equal(validateBdPhone('01712345678'), true);
  assert.equal(validateBdPhone('+8801812-345678'), true);
  assert.equal(validateBdPhone('8801912 345 678'), true);
  assert.equal(validateBdPhone('01112345678'), false);
  assert.equal(validateBdPhone('12345'), false);
});
