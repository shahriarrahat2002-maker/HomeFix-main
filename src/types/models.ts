export type Language = 'en' | 'bn';

export type UserRole = 'customer' | 'technician' | 'shop' | 'admin';

export type PriceLevel = 1 | 2 | 3;

export type TechnicianTier = 'Bronze' | 'Silver' | 'Gold';

export type ServiceCategory =
  | 'Cooling & AC'
  | 'Home Appliances'
  | 'Electrical & Power'
  | 'Plumbing & Water'
  | 'Internet & Security'
  | 'Home Improvement';

export interface ServiceFaq {
  question: string;
  questionBn: string;
  answer: string;
  answerBn: string;
}

export interface Service {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  category: ServiceCategory;
  categoryBn: string;
  icon: string;
  description: string;
  descriptionBn: string;
  basePrice: number;
  minPrice: number;
  maxPrice: number;
  visitFee: number;
  warrantyDays: number;
  slaMinutes: number;
  popular?: boolean;
  faqs: ServiceFaq[];
  isActive: boolean;
}

export interface Area {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  zone: 'North' | 'Central' | 'South' | 'East';
  lat: number;
  lng: number;
  description: string;
  descriptionBn: string;
  isActive: boolean;
}

export interface PortfolioItem {
  id: string;
  title: string;
  area: string;
  completedDate: string;
  summary: string;
  imageUrl?: string;
}

export interface Technician {
  id: string;
  name: string;
  nameBn: string;
  shopId?: string;
  photoUrl: string;
  specialty: string;
  specialtyBn: string;
  tagline: string;
  taglineBn: string;
  bio: string;
  bioBn: string;
  experienceYears: number;
  skills: string[];
  serviceIds: string[];
  areaIds: string[];
  primaryAreaId: string;
  isOnline: boolean;
  isVerified: boolean;
  rating: number;
  ratingCount: number;
  jobsCompleted: number;
  acceptanceRate: number;
  completionRate: number;
  responseMinutes: number;
  priceLevel: PriceLevel;
  tier: TechnicianTier;
  badges: string[];
  certifications: string[];
  priceOverrides: Record<string, number>;
  languages: string[];
  availabilityHours: string;
  portfolio: PortfolioItem[];
  featured?: boolean;
}

export interface Shop {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  coverUrl: string;
  tagline: string;
  taglineBn: string;
  about: string;
  aboutBn: string;
  areaIds: string[];
  primaryAreaId: string;
  address: string;
  isVerified: boolean;
  isOnline: boolean;
  rating: number;
  ratingCount: number;
  jobsCompleted: number;
  responseMinutes: number;
  priceLevel: PriceLevel;
  staffIds: string[];
  serviceIds: string[];
  establishedYear: number;
  hours: string;
  featured?: boolean;
}

export interface Review {
  id: string;
  bookingId: string;
  customerName: string;
  customerArea: string;
  technicianId?: string;
  shopId?: string;
  serviceId: string;
  rating: number;
  tags: string[];
  comment: string;
  reply?: string;
  createdAt: string;
  verifiedBooking: boolean;
}

export interface FixGuideSection {
  heading: string;
  body: string;
  tip?: string;
}

export interface FixGuide {
  id: string;
  slug: string;
  title: string;
  titleBn: string;
  category: string;
  categoryBn: string;
  areaId?: string;
  areaLabel: string;
  areaLabelBn: string;
  relatedServiceId: string;
  excerpt: string;
  excerptBn: string;
  readMinutes: number;
  publishedAt: string;
  authorName: string;
  authorRole: string;
  coverUrl?: string;
  accentTone: 'warm' | 'forest' | 'slate' | 'amber';
  sections: FixGuideSection[];
}

export type ExpertSortOption = 'rating' | 'price_asc' | 'price_desc' | 'response' | 'jobs';

export type ExpertEntityFilter = 'all' | 'individual' | 'shop';

export interface ExploreFilters {
  query: string;
  serviceId: string;
  areaId: string;
  minRating: number;
  priceLevel: PriceLevel | 0;
  onlineOnly: boolean;
  verifiedOnly: boolean;
  entityType: ExpertEntityFilter;
  sort: ExpertSortOption;
}

export interface DirectoryListingItem {
  kind: 'technician' | 'shop';
  id: string;
  slugOrId: string;
  name: string;
  nameBn: string;
  photoUrl: string;
  specialty: string;
  specialtyBn: string;
  tagline: string;
  taglineBn: string;
  primaryAreaId: string;
  areaIds: string[];
  serviceIds: string[];
  rating: number;
  ratingCount: number;
  jobsCompleted: number;
  responseMinutes: number;
  priceLevel: PriceLevel;
  isVerified: boolean;
  isOnline: boolean;
  tier?: TechnicianTier;
  staffCount?: number;
  shopId?: string;
  startingPrice: number;
}
