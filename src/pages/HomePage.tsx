import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  Quote,
  Search,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react';
import { ASSETS, PLATFORM_STATS } from '../data/seedData';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import { useDirectory } from '../context/DirectoryContext';
import { ServiceCard } from '../components/ui/ServiceCard';
import { ExpertCard } from '../components/ui/ExpertCard';
import { GuideCard } from '../components/ui/GuideCard';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { Reveal } from '../components/ui/Reveal';

const POPULAR_CHIPS = [
  { id: 'ac-repair', labelEn: 'AC Repair', labelBn: 'এসি রিপেয়ার' },
  { id: 'fridge', labelEn: 'Fridge', labelBn: 'ফ্রিজ' },
  { id: 'wifi-router', labelEn: 'Wi-Fi', labelBn: 'ওয়াই-ফাই' },
  { id: 'plumbing', labelEn: 'Plumbing', labelBn: 'প্লাম্বিং' },
  { id: 'electrical', labelEn: 'Electrical', labelBn: 'ইলেকট্রিক্যাল' },
];

export function HomePage() {
  const { lang, t } = useI18n();
  const { openQuickBook } = useDirectory();
  const navigate = useNavigate();

  const services = directoryService.getServices();
  const areas = directoryService.getAreas();
  const allListings = directoryService.getAllListings();
  const featuredListings = allListings
    .filter((item) => item.kind === 'technician')
    .sort((a, b) => b.rating - a.rating || b.jobsCompleted - a.jobsCompleted)
    .slice(0, 6);
  const guides = directoryService.getGuides().slice(0, 3);
  const testimonials = directoryService
    .getReviews()
    .filter((r) => r.verifiedBooking && r.rating >= 5 && !(r as { hidden?: boolean }).hidden)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);
  const technicians = directoryService.getTechnicians();
  const avgRating = technicians.length
    ? technicians.reduce((sum, tech) => sum + tech.rating, 0) / technicians.length
    : 4.9;
  const onlineCount = technicians.filter((tech) => tech.isOnline).length;

  const [selectedService, setSelectedService] = useState('');
  const [selectedArea, setSelectedArea] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedService) params.set('service', selectedService);
    if (selectedArea) params.set('area', selectedArea);
    const qs = params.toString();
    navigate(qs ? `/explore?${qs}` : '/explore');
  };

  const featuredServices = services.slice(0, 8);

  const trustItems = [
    {
      icon: BadgeCheck,
      title: t('trustVerifiedTitle'),
      desc: t('trustVerifiedDesc'),
    },
    {
      icon: Wallet,
      title: t('trustPricingTitle'),
      desc: t('trustPricingDesc'),
    },
    {
      icon: Star,
      title: t('trustReviewsTitle'),
      desc: t('trustReviewsDesc'),
    },
    {
      icon: ShieldCheck,
      title: t('trustWarrantyTitle'),
      desc: t('trustWarrantyDesc'),
    },
  ];

  const steps = [
    { number: '01.', title: t('step1Title'), desc: t('step1Desc') },
    { number: '02.', title: t('step2Title'), desc: t('step2Desc') },
    { number: '03.', title: t('step3Title'), desc: t('step3Desc') },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="hf-hero-bg pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="hf-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold mb-5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#047857] tracking-wide shadow-sm">
                  <span className="hf-live-dot" aria-hidden="true" />
                  {t('heroBadge')}
                </span>
                <span className="text-[#475569] font-medium">{t('heroCount')}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-bold text-[#0F172A] leading-[1.1] max-w-2xl">
                {t('heroTitle')}
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
                {t('heroSubtitle')}
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-8 bg-white border border-[#E2E8F0] rounded-[24px] sm:rounded-full p-2 shadow-[0_6px_24px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="flex-1 min-w-0 px-3 py-1.5">
                  <label htmlFor="hero-service" className="block text-[11px] font-semibold text-[#475569]">
                    {t('searchServiceLabel')}
                  </label>
                  <select
                    id="hero-service"
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-[#0F172A] focus:outline-none mt-0.5"
                  >
                    <option value="">{t('searchAllServices')}</option>
                    {services.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {lang === 'bn' ? svc.nameBn : svc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hidden sm:block w-px h-8 bg-[#E2E8F0]" aria-hidden="true" />

                <div className="flex-1 min-w-0 px-3 py-1.5 border-t sm:border-t-0 border-[#E2E8F0]">
                  <label htmlFor="hero-area" className="block text-[11px] font-semibold text-[#475569]">
                    {t('searchAreaLabel')}
                  </label>
                  <select
                    id="hero-area"
                    value={selectedArea}
                    onChange={(e) => setSelectedArea(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-[#0F172A] focus:outline-none mt-0.5"
                  >
                    <option value="">{t('searchAllAreas')}</option>
                    {areas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {lang === 'bn' ? area.nameBn : area.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  {t('searchButton')}
                </button>
              </form>

              {/* Popular Searches */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#475569] font-medium mr-1">{t('popularSearches')}</span>
                {POPULAR_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => navigate(`/explore?service=${chip.id}`)}
                    className="px-3.5 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#0F172A] font-medium hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap"
                  >
                    {lang === 'bn' ? chip.labelBn : chip.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <div className="relative rounded-[24px] overflow-hidden border border-[#E2E8F0] bg-[#EEF2F7] aspect-[16/10] lg:aspect-auto lg:flex-1 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">
                <ImageWithFallback
                  src={ASSETS.heroRepair}
                  alt="Verified HomeFix technician servicing a split AC in a sunlit Dhaka apartment"
                  className="w-full h-full object-cover"
                />
                <div className="hf-float absolute top-4 left-4 bg-white/95 backdrop-blur rounded-2xl px-3.5 py-2.5 shadow-[0_10px_30px_rgba(15,23,42,0.18)] flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-amber-50 text-[#F59E0B] flex items-center justify-center">
                    <Star className="w-4.5 h-4.5 fill-current" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-[11px] font-medium text-[#475569]">{t('heroRatingCard')}</span>
                    <span className="block text-sm font-bold text-[#0F172A] tabular-nums">
                      {avgRating.toFixed(1)} / 5
                    </span>
                  </span>
                </div>
                <div
                  className="hf-float hidden sm:flex absolute top-20 right-4 bg-white/95 backdrop-blur rounded-2xl px-3.5 py-2.5 shadow-[0_10px_30px_rgba(15,23,42,0.18)] items-center gap-2.5"
                  style={{ animationDelay: '1.2s' }}
                >
                  <span className="w-9 h-9 rounded-xl bg-emerald-50 text-[#047857] flex items-center justify-center">
                    <Bike className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-[11px] font-medium text-[#475569]">{t('heroEtaCard')}</span>
                    <span className="block text-sm font-bold text-[#0F172A]">{t('heroEtaValue')}</span>
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-5 text-white">
                  <p className="text-xs font-medium text-white/85 flex items-center gap-2">
                    <span className="hf-live-dot" aria-hidden="true" />
                    {onlineCount > 0 ? `${onlineCount} pros online now · ` : ''}Dhanmondi · Gulshan · Uttara · Mirpur
                  </p>
                  <p className="text-sm font-semibold mt-0.5">
                    45-min average arrival · 15–60 day service warranty
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Trust Row */}
          <div className="mt-12 pt-8 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trustItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#EEF2F7] text-[#047857] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A]">{item.title}</h2>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Explore by Service */}
      <section className="py-14 lg:py-20 border-t border-[#E2E8F0]">
        <div className="hf-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                {t('exploreByServiceTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] mt-1.5">
                {t('exploreByServiceSub')}
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              {t('viewAllServices')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredServices.map((service, idx) => (
              <Reveal key={service.id} delay={(idx % 4) * 70} className="h-full">
                <ServiceCard
                  service={service}
                  technicianCount={directoryService.getTechnicianCountForService(service.id)}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Technicians */}
      <section className="py-14 lg:py-20 border-t border-[#E2E8F0]">
        <div className="hf-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                {t('featuredTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] mt-1.5">{t('featuredSub')}</p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              {t('viewAllExperts')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredListings.map((item, idx) => (
              <Reveal key={item.id} delay={(idx % 3) * 90} className="h-full">
                <ExpertCard item={item} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-14 lg:py-20 bg-[#EEF2F7]/65 border-y border-[#E2E8F0]">
        <div className="hf-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                {t('howItWorksTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] mt-1.5">{t('howItWorksSub')}</p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/how-it-works"
                className="text-sm font-semibold text-[#0F172A] hover:text-[#2563EB] whitespace-nowrap"
              >
                Full walkthrough →
              </Link>
              <button
                type="button"
                onClick={() => openQuickBook({ mode: 'auto' })}
                className="px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                Instant Dispatch
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step, idx) => (
              <Reveal key={step.number} delay={idx * 110} className="h-full">
                <div className="hf-card hf-lift h-full p-6 sm:p-7">
                  <div className="w-10 h-10 rounded-xl bg-[#2563EB] text-white text-sm font-bold tabular-nums flex items-center justify-center mb-4 shadow-[0_6px_16px_rgba(37,99,235,0.3)]">
                    {step.number.replace('.', '')}
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A]">{step.title}</h3>
                  <p className="text-sm text-[#475569] mt-2 leading-relaxed">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Fix Guides */}
      <section className="py-14 lg:py-20">
        <div className="hf-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                {t('latestGuidesTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] mt-1.5">{t('latestGuidesSub')}</p>
            </div>
            <Link
              to="/guides"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              {t('viewAllGuides')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {guides.map((guide, idx) => (
              <Reveal key={guide.id} delay={idx * 90} className="h-full">
                <GuideCard guide={guide} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="py-14 lg:py-20 border-t border-[#E2E8F0]">
          <div className="hf-container">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold tracking-wide text-[#047857] mb-2">
                {t('testimonialsEyebrow')}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{t('testimonialsTitle')}</h2>
              <p className="text-sm sm:text-base text-[#475569] mt-1.5">{t('testimonialsSub')}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((review, idx) => {
                const tech = review.technicianId
                  ? directoryService.getTechnicianById(review.technicianId)
                  : undefined;
                const service = directoryService.getServiceById(review.serviceId);
                return (
                  <Reveal key={review.id} delay={idx * 100} className="h-full">
                    <figure className="hf-card hf-lift h-full p-6 sm:p-7 flex flex-col">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex gap-0.5 text-[#F59E0B]" aria-label={`${review.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${i < review.rating ? 'fill-current' : 'opacity-30'}`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <Quote className="w-6 h-6 text-[#2563EB]/20" aria-hidden="true" />
                      </div>
                      <blockquote className="text-sm sm:text-[15px] text-[#0F172A] leading-relaxed flex-1">
                        “{review.comment}”
                      </blockquote>
                      <figcaption className="mt-5 pt-4 border-t border-[#E2E8F0] flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="w-10 h-10 rounded-full bg-[#EEF2F7] text-[#2563EB] font-bold flex items-center justify-center"
                        >
                          {review.customerName.charAt(0)}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-[#0F172A] truncate">
                            {review.customerName} · {review.customerArea}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-[#475569] truncate">
                            <BadgeCheck className="w-3.5 h-3.5 text-[#047857] shrink-0" aria-hidden="true" />
                            {t('verifiedBooking')}
                            {service ? ` · ${lang === 'bn' ? service.nameBn : service.name}` : ''}
                            {tech ? ` · ${lang === 'bn' ? tech.nameBn : tech.name}` : ''}
                          </span>
                        </span>
                      </figcaption>
                    </figure>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Stats Band */}
      <section className="py-6">
        <div className="hf-container">
          <Reveal>
            <div className="relative overflow-hidden rounded-[24px] bg-[#0F172A] text-white px-6 py-10 sm:px-10 sm:py-12">
              <div
                aria-hidden="true"
                className="absolute -top-24 -right-16 w-72 h-72 rounded-full bg-[#2563EB]/30 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-28 -left-10 w-72 h-72 rounded-full bg-[#047857]/25 blur-3xl"
              />
              <div className="relative">
                <p className="text-xs font-semibold tracking-wide text-[#F59E0B]">{t('statsEyebrow')}</p>
                <h2 className="text-2xl sm:text-3xl font-bold mt-2 max-w-xl">{t('statsTitle')}</h2>
                <dl className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
                  {PLATFORM_STATS.map((stat) => (
                    <div key={stat.labelEn} className="flex flex-col-reverse border-l-2 border-white/15 pl-4">
                      <dt className="text-xs sm:text-sm text-white/70 mt-1">
                        {lang === 'bn' ? stat.labelBn : stat.labelEn}
                      </dt>
                      <dd className="text-3xl sm:text-4xl font-bold tabular-nums">{stat.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA Banner for Technicians & Shops */}
      <section className="pt-8 pb-4">
        <div className="hf-container">
          <div className="rounded-[24px] overflow-hidden bg-[#0F172A] text-white grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_6px_24px_rgba(15,23,42,0.12)]">
            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#F59E0B] tracking-wide mb-3">
                FOR TECHNICIANS & REPAIR SHOPS
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight">{t('ctaTitle')}</h2>
              <p className="text-sm sm:text-base text-white/75 mt-3 leading-relaxed">
                {t('ctaSubtitle')}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/join-technician"
                  className="px-6 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                >
                  {t('ctaJoinTech')}
                </Link>
                <Link
                  to="/register-shop"
                  className="px-6 py-3 rounded-full text-sm font-semibold text-white border border-white/25 hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  {t('ctaRegisterShop')}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[240px]">
              <ImageWithFallback
                src={ASSETS.ctaWorkshop}
                alt="Dhaka home repair workshop team reviewing bookings"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
