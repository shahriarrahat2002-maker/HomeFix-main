import {
  AREAS,
  FIX_GUIDES,
  GENERAL_FAQS,
  REVIEWS,
  SERVICES,
  SHOPS,
  TECHNICIANS,
} from '../data/seedData';
import type {
  Area,
  DirectoryListingItem,
  ExploreFilters,
  FixGuide,
  Review,
  Service,
  Shop,
  Technician,
} from '../types/models';
import {
  buildDirectoryListings,
  countTechniciansByArea,
  countTechniciansByService,
  filterAndSortListings,
} from '../utils/directoryFilters';
import { apiRequest } from './apiClient';

const SAVED_KEY = 'homefix_saved_ids_v1';
const SUBMISSIONS_KEY = 'homefix_demo_submissions_v1';

export interface DemoSubmissionRecord {
  id: string;
  type:
    | 'technician_application'
    | 'shop_registration'
    | 'profile_claim'
    | 'contact'
    | 'newsletter'
    | 'report'
    | 'quick_booking';
  createdAt: string;
  payload: Record<string, unknown>;
}

let liveServices: Service[] = SERVICES;
let liveAreas: Area[] = AREAS;
let liveTechnicians: Technician[] = TECHNICIANS;
let liveShops: Shop[] = SHOPS;
let liveReviews: Review[] = REVIEWS;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export const directoryService = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  async refreshFromApi(): Promise<void> {
    try {
      const data = await apiRequest<{
        services?: Service[];
        areas?: Area[];
        technicians?: Technician[];
        shops?: Shop[];
        reviews?: Review[];
      }>('/api/directory');
      if (Array.isArray(data.services) && data.services.length > 0) liveServices = data.services;
      if (Array.isArray(data.areas) && data.areas.length > 0) liveAreas = data.areas;
      if (Array.isArray(data.technicians)) liveTechnicians = data.technicians;
      if (Array.isArray(data.shops)) liveShops = data.shops;
      if (Array.isArray(data.reviews)) liveReviews = data.reviews;
      notifyListeners();
    } catch {
      // Keep fallback seed data if backend is temporarily unreachable
    }
  },

  getServices(): Service[] {
    return liveServices.filter((s) => s.isActive);
  },

  getServiceBySlug(slug: string): Service | undefined {
    return liveServices.find((s) => s.slug === slug || s.id === slug);
  },

  getServiceById(id: string): Service | undefined {
    return liveServices.find((s) => s.id === id);
  },

  getAreas(): Area[] {
    return liveAreas.filter((a) => a.isActive);
  },

  getAreaBySlug(slug: string): Area | undefined {
    return liveAreas.find((a) => a.slug === slug || a.id === slug);
  },

  getAreaById(id: string): Area | undefined {
    return liveAreas.find((a) => a.id === id);
  },

  getTechnicians(): Technician[] {
    return liveTechnicians;
  },

  getFeaturedTechnicians(): Technician[] {
    return liveTechnicians.filter((t) => t.featured).slice(0, 6);
  },

  getTechnicianById(id: string): Technician | undefined {
    return liveTechnicians.find((t) => t.id === id);
  },

  getTechniciansForService(serviceId: string): Technician[] {
    return liveTechnicians
      .filter((t) => t.serviceIds.includes(serviceId))
      .sort((a, b) => b.rating - a.rating || b.jobsCompleted - a.jobsCompleted);
  },

  getTechniciansForArea(areaId: string): Technician[] {
    return liveTechnicians
      .filter((t) => t.areaIds.includes(areaId))
      .sort((a, b) => b.rating - a.rating || b.jobsCompleted - a.jobsCompleted);
  },

  getShops(): Shop[] {
    return liveShops;
  },

  getShopBySlugOrId(slugOrId: string): Shop | undefined {
    return liveShops.find((s) => s.slug === slugOrId || s.id === slugOrId);
  },

  getShopsForArea(areaId: string): Shop[] {
    return liveShops.filter((s) => s.areaIds.includes(areaId));
  },

  getStaffForShop(shop: Shop): Technician[] {
    return liveTechnicians.filter((t) => shop.staffIds.includes(t.id) || t.shopId === shop.id);
  },

  getAllListings(): DirectoryListingItem[] {
    return buildDirectoryListings(liveTechnicians, liveShops, liveServices);
  },

  searchListings(filters: ExploreFilters): DirectoryListingItem[] {
    const all = buildDirectoryListings(liveTechnicians, liveShops, liveServices);
    const servicesMap = new Map(liveServices.map((s) => [s.id, s]));
    return filterAndSortListings(all, filters, servicesMap);
  },

  getTechnicianCountForService(serviceId: string): number {
    return countTechniciansByService(liveTechnicians, serviceId);
  },

  getTechnicianCountForArea(areaId: string): number {
    return countTechniciansByArea(liveTechnicians, areaId);
  },

  getReviews(): Review[] {
    return liveReviews;
  },

  getReviewsForTechnician(technicianId: string): Review[] {
    return liveReviews.filter((r) => r.technicianId === technicianId && !(r as any).hidden);
  },

  getReviewsForShop(shopId: string): Review[] {
    return liveReviews.filter((r) => r.shopId === shopId && !(r as any).hidden);
  },

  getGuides(): FixGuide[] {
    return FIX_GUIDES;
  },

  getGuideBySlug(slug: string): FixGuide | undefined {
    return FIX_GUIDES.find((g) => g.slug === slug || g.id === slug);
  },

  getGeneralFaqs() {
    return GENERAL_FAQS;
  },

  getSavedIds(): string[] {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  },

  saveSavedIds(ids: string[]): void {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
    } catch {
      // Ignore storage quota issues
    }
  },

  recordDemoSubmission(
    type: DemoSubmissionRecord['type'],
    payload: Record<string, unknown>,
  ): DemoSubmissionRecord {
    const record: DemoSubmissionRecord = {
      id: `HF-${Math.floor(100000 + Math.random() * 900000)}`,
      type,
      createdAt: new Date().toISOString(),
      payload,
    };
    try {
      const existingRaw = localStorage.getItem(SUBMISSIONS_KEY);
      const existing: DemoSubmissionRecord[] = existingRaw ? JSON.parse(existingRaw) : [];
      existing.unshift(record);
      localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(existing.slice(0, 50)));
    } catch {
      // Ignore storage failures
    }
    apiRequest('/api/submissions', {
      method: 'POST',
      body: JSON.stringify({ type, payload }),
    }).catch(() => {});
    return record;
  },
};
