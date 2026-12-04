import type {
  DirectoryListingItem,
  ExploreFilters,
  PriceLevel,
  Review,
  Service,
  Shop,
  Technician,
} from '../types/models';

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString('en-BD')}`;
}

export function getPriceLevelSymbol(level: PriceLevel): string {
  if (level === 1) return '৳';
  if (level === 2) return '৳৳';
  return '৳৳৳';
}

export function getTechnicianStartingPrice(
  tech: Technician,
  servicesMap: Map<string, Service>,
): number {
  const prices: number[] = [];
  for (const serviceId of tech.serviceIds) {
    const override = tech.priceOverrides[serviceId];
    if (typeof override === 'number') {
      prices.push(override);
    } else {
      const svc = servicesMap.get(serviceId);
      if (svc) prices.push(svc.basePrice);
    }
  }
  if (prices.length === 0) return 500;
  return Math.min(...prices);
}

export function getShopStartingPrice(
  shop: Shop,
  servicesMap: Map<string, Service>,
): number {
  const prices: number[] = [];
  for (const serviceId of shop.serviceIds) {
    const svc = servicesMap.get(serviceId);
    if (svc) prices.push(svc.basePrice);
  }
  if (prices.length === 0) return 600;
  return Math.min(...prices);
}

export function buildDirectoryListings(
  technicians: Technician[],
  shops: Shop[],
  services: Service[],
): DirectoryListingItem[] {
  const servicesMap = new Map(services.map((s) => [s.id, s]));

  const techItems: DirectoryListingItem[] = technicians.map((t) => ({
    kind: 'technician',
    id: t.id,
    slugOrId: t.id,
    name: t.name,
    nameBn: t.nameBn,
    photoUrl: t.photoUrl,
    specialty: t.specialty,
    specialtyBn: t.specialtyBn,
    tagline: t.tagline,
    taglineBn: t.taglineBn,
    primaryAreaId: t.primaryAreaId,
    areaIds: t.areaIds,
    serviceIds: t.serviceIds,
    rating: t.rating,
    ratingCount: t.ratingCount,
    jobsCompleted: t.jobsCompleted,
    responseMinutes: t.responseMinutes,
    priceLevel: t.priceLevel,
    isVerified: t.isVerified,
    isOnline: t.isOnline,
    tier: t.tier,
    shopId: t.shopId,
    startingPrice: getTechnicianStartingPrice(t, servicesMap),
  }));

  const shopItems: DirectoryListingItem[] = shops.map((s) => ({
    kind: 'shop',
    id: s.id,
    slugOrId: s.slug,
    name: s.name,
    nameBn: s.nameBn,
    photoUrl: s.coverUrl,
    specialty: 'Verified Repair Shop',
    specialtyBn: 'ভেরিফায়েড রিপেয়ার শপ',
    tagline: s.tagline,
    taglineBn: s.taglineBn,
    primaryAreaId: s.primaryAreaId,
    areaIds: s.areaIds,
    serviceIds: s.serviceIds,
    rating: s.rating,
    ratingCount: s.ratingCount,
    jobsCompleted: s.jobsCompleted,
    responseMinutes: s.responseMinutes,
    priceLevel: s.priceLevel,
    isVerified: s.isVerified,
    isOnline: s.isOnline,
    staffCount: s.staffIds.length,
    startingPrice: getShopStartingPrice(s, servicesMap),
  }));

  return [...techItems, ...shopItems];
}

export function filterAndSortListings(
  listings: DirectoryListingItem[],
  filters: ExploreFilters,
  servicesMap?: Map<string, Service>,
): DirectoryListingItem[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  const filtered = listings.filter((item) => {
    if (filters.entityType === 'individual' && item.kind !== 'technician') return false;
    if (filters.entityType === 'shop' && item.kind !== 'shop') return false;
    if (filters.serviceId && !item.serviceIds.includes(filters.serviceId)) return false;
    if (filters.areaId && !item.areaIds.includes(filters.areaId)) return false;
    if (filters.minRating > 0 && item.rating < filters.minRating) return false;
    if (filters.priceLevel > 0 && item.priceLevel !== filters.priceLevel) return false;
    if (filters.onlineOnly && !item.isOnline) return false;
    if (filters.verifiedOnly && !item.isVerified) return false;

    if (normalizedQuery) {
      const serviceNames = servicesMap
        ? item.serviceIds
            .map((id) => {
              const svc = servicesMap.get(id);
              return svc ? `${svc.name} ${svc.nameBn}` : '';
            })
            .join(' ')
        : '';

      const haystack = [
        item.name,
        item.nameBn,
        item.specialty,
        item.specialtyBn,
        item.tagline,
        item.taglineBn,
        serviceNames,
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'price_asc':
        return a.startingPrice - b.startingPrice || b.rating - a.rating;
      case 'price_desc':
        return b.startingPrice - a.startingPrice || b.rating - a.rating;
      case 'response':
        return a.responseMinutes - b.responseMinutes || b.rating - a.rating;
      case 'jobs':
        return b.jobsCompleted - a.jobsCompleted || b.rating - a.rating;
      case 'rating':
      default:
        return b.rating - a.rating || b.ratingCount - a.ratingCount;
    }
  });

  return sorted;
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number,
): { items: T[]; totalPages: number; safePage: number } {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    totalPages,
    safePage,
  };
}

export function countTechniciansByService(
  technicians: Technician[],
  serviceId: string,
): number {
  return technicians.filter((t) => t.serviceIds.includes(serviceId)).length;
}

export function countTechniciansByArea(
  technicians: Technician[],
  areaId: string,
): number {
  return technicians.filter((t) => t.areaIds.includes(areaId)).length;
}

export interface RatingBreakdownRow {
  stars: number;
  count: number;
  percentage: number;
}

export function computeRatingBreakdown(reviews: Review[]): RatingBreakdownRow[] {
  const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const rev of reviews) {
    const bucket = Math.min(5, Math.max(1, Math.round(rev.rating)));
    counts[bucket] += 1;
  }
  const total = reviews.length;
  return [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: counts[stars],
    percentage: total > 0 ? Math.round((counts[stars] / total) * 100) : 0,
  }));
}

export function validateBdPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(?:\+?88)?01[3-9]\d{8}$/.test(cleaned);
}

export const formatBdt = formatBDT;
export const isValidBangladeshPhone = validateBdPhone;
