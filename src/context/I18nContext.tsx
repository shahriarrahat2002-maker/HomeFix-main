import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Language } from '../types/models';

const LANG_KEY = 'homefix_lang_v1';

const DICTIONARY = {
  en: {
    brand: 'HomeFix',
    navExplore: 'Find Experts',
    navServices: 'Services',
    navAreas: 'Areas',
    navGuides: 'Fix Guides',
    navPartners: 'For Partners',
    navJoin: 'Join as Technician',
    navPricing: 'Rate Card',
    navHowItWorks: 'How It Works',
    heroBadge: 'LIVE IN DHAKA',
    heroCount: '500+ verified technicians across 18+ Dhaka areas',
    heroTitle: 'Trusted home repair experts across Dhaka',
    heroSubtitle:
      'Browse verified AC, refrigerator, washing machine, Wi-Fi, plumbing, and electrical pros. Compare transparent ৳ pricing and real reviews, then book direct or auto-dispatch.',
    searchServiceLabel: 'Select service',
    searchAllServices: 'All home services',
    searchAreaLabel: 'Select Dhaka area',
    searchAllAreas: 'All Dhaka areas',
    searchButton: 'Search Experts',
    popularSearches: 'Popular searches:',
    trustVerifiedTitle: 'Verified Technicians',
    trustVerifiedDesc: 'NID-checked, skill-vetted pros and licensed Dhaka shops.',
    trustPricingTitle: 'Upfront Pricing',
    trustPricingDesc: 'Clear visit fees and standard BDT rate ranges before you book.',
    trustReviewsTitle: 'Real Reviews',
    trustReviewsDesc: 'Ratings only from verified completed Dhaka home visits.',
    trustWarrantyTitle: 'Service Warranty',
    trustWarrantyDesc: '15–60 day workmanship protection with free revisits.',
    exploreByServiceTitle: 'Explore by Service',
    exploreByServiceSub: 'Transparent BDT visit fees and verified pros for every home fix.',
    viewAllServices: 'View All 17 Services',
    featuredTitle: 'Featured Technicians',
    featuredSub: 'Top-rated specialists ready for direct booking or instant Dhaka dispatch.',
    viewAllExperts: 'Explore All Experts',
    howItWorksTitle: 'How HomeFix Works',
    howItWorksSub: 'Book a trusted specialist in three predictable steps—no hidden visit charges.',
    step1Title: 'Search or describe your issue',
    step1Desc: 'Pick a service and Dhaka area, compare transparent BDT rate ranges, or open any expert profile.',
    step2Title: 'Book direct or instant dispatch',
    step2Desc: 'Send your request straight to your chosen technician/shop, or auto-dispatch to nearby online pros.',
    step3Title: 'Verified fix with warranty',
    step3Desc: 'Approve the on-site quote in-app, confirm via Start/Finish OTP, pay cleanly, and enjoy up to 60 days warranty.',
    latestGuidesTitle: 'Latest Fix Guides',
    latestGuidesSub: 'Practical Dhaka home maintenance checklists written by our Gold-tier technicians.',
    viewAllGuides: 'View All Guides',
    ctaTitle: 'Are you a technician or repair shop? Join HomeFix',
    ctaSubtitle:
      'Get steady verified bookings across your preferred Dhaka areas, clear weekly payouts via bKash/Nagad/bank, and a public profile that builds trust.',
    ctaJoinTech: 'Join as Technician',
    ctaRegisterShop: 'Register a Shop',
    testimonialsEyebrow: 'LOVED ACROSS DHAKA',
    testimonialsTitle: 'What Dhaka households say',
    testimonialsSub: 'Every review comes from a verified, completed HomeFix booking.',
    heroRatingCard: 'Average rating',
    heroEtaCard: 'Technician on the way',
    heroEtaValue: 'Arriving in 18 min',
    statsEyebrow: 'HOMEFIX IN NUMBERS',
    statsTitle: 'Dhaka trusts HomeFix for everyday repairs',
    verifiedBooking: 'Verified booking',
    verified: 'Verified',
    onlineNow: 'Available now',
    offline: 'Scheduled only',
    bookNow: 'Book Now',
    viewProfile: 'View Profile',
    save: 'Save',
    saved: 'Saved',
    compare: 'Compare',
    comparing: 'Comparing',
    share: 'Share',
    fromPrice: 'From',
    expertsCount: 'experts',
    jobsDone: 'jobs',
    minReply: 'min reply',
    filters: 'Filters',
    clearFilters: 'Clear all',
    sortBy: 'Sort by',
    noResultsTitle: 'No experts match these filters',
    noResultsSub: 'Try widening your Dhaka area, clearing price filters, or switching to All Experts.',
    footerBlurb:
      'Dhaka’s trusted directory and booking platform for verified home appliance repairs, electrical, plumbing, and networking specialists.',
    footerExplore: 'Explore',
    footerBusiness: 'For Business',
    footerCompany: 'Company',
    footerNewsletterTitle: 'Stay in the loop',
    footerNewsletterSub: 'Seasonal AC & appliance care tips plus Dhaka rate updates.',
    footerNewsletterPlaceholder: 'Enter your email',
    footerSubscribe: 'Subscribe',
    footerRights: 'All rights reserved.',
  },
  bn: {
    brand: 'হোমফিক্স',
    navExplore: 'বিশেষজ্ঞ খুঁজুন',
    navServices: 'সার্ভিসসমূহ',
    navAreas: 'এলাকাসমূহ',
    navGuides: 'ফিক্স গাইড',
    navPartners: 'পার্টনারদের জন্য',
    navJoin: 'টেকনিশিয়ান হিসেবে যোগ দিন',
    navPricing: 'রেট কার্ড',
    navHowItWorks: 'কীভাবে কাজ করে',
    heroBadge: 'ঢাকায় লাইভ',
    heroCount: 'ঢাকার ১৮+ এলাকায় ৫০০+ ভেরিফায়েড টেকনিশিয়ান',
    heroTitle: 'ঢাকা জুড়ে বিশ্বস্ত হোম রিপেয়ার বিশেষজ্ঞ',
    heroSubtitle:
      'এসি, ফ্রিজ, ওয়াশিং মেশিন, ওয়াই-ফাই, প্লাম্বিং ও ইলেকট্রিক্যালের ভেরিফায়েড টেকনিশিয়ান খুঁজুন। স্বচ্ছ ৳ রেট ও আসল রিভিউ দেখে সরাসরি বা ইনস্ট্যান্ট বুক করুন।',
    searchServiceLabel: 'সার্ভিস বেছে নিন',
    searchAllServices: 'সকল হোম সার্ভিস',
    searchAreaLabel: 'ঢাকার এলাকা বেছে নিন',
    searchAllAreas: 'ঢাকার সকল এলাকা',
    searchButton: 'বিশেষজ্ঞ খুঁজুন',
    popularSearches: 'জনপ্রিয় সার্চ:',
    trustVerifiedTitle: 'ভেরিফায়েড টেকনিশিয়ান',
    trustVerifiedDesc: 'এনআইডি যাচাইকৃত ও দক্ষতা পরীক্ষিত টেকনিশিয়ান এবং রিপেয়ার শপ।',
    trustPricingTitle: 'স্বচ্ছ ও অগ্রিম রেট',
    trustPricingDesc: 'বুকিংয়ের আগেই ভিজিট ফি এবং স্ট্যান্ডার্ড ৳ রেট জেনে নিন।',
    trustReviewsTitle: 'আসল রিভিউ',
    trustReviewsDesc: 'শুধুমাত্র সম্পন্ন হওয়া ভেরিফায়েড কাজের গ্রাহকদের রিভিউ।',
    trustWarrantyTitle: 'সার্ভিস ওয়ারেন্টি',
    trustWarrantyDesc: '১৫–৬০ দিনের সার্ভিস ওয়ারেন্টি ও ফ্রি রিভিজিট সুবিধা।',
    exploreByServiceTitle: 'সার্ভিস অনুযায়ী খুঁজুন',
    exploreByServiceSub: 'প্রতিটি হোম রিপেয়ারের জন্য নির্ধারিত ভিজিট ফি ও দক্ষ টেকনিশিয়ান।',
    viewAllServices: 'সব ১৭টি সার্ভিস দেখুন',
    featuredTitle: 'সেরা ভেরিফায়েড টেকনিশিয়ান',
    featuredSub: 'সরাসরি বুকিং বা তাৎক্ষণিক ডিসপ্যাচের জন্য প্রস্তুত শীর্ষ রেটেড বিশেষজ্ঞরা।',
    viewAllExperts: 'সকল বিশেষজ্ঞ দেখুন',
    howItWorksTitle: 'হোমফিক্স কীভাবে কাজ করে',
    howItWorksSub: 'তিনটি সহজ ধাপে কোনো গোপন চার্জ ছাড়াই বিশ্বস্ত সার্ভিস নিন।',
    step1Title: 'সার্ভিস খুঁজুন বা সমস্যা লিখুন',
    step1Desc: 'আপনার সার্ভিস ও ঢাকার এলাকা বেছে নিন, রেট কার্ড ও রিভিউ তুলনা করুন।',
    step2Title: 'ডাইরেক্ট বা ইনস্ট্যান্ট বুকিং',
    step2Desc: 'পছন্দের টেকনিশিয়ানকে সরাসরি রিকোয়েস্ট পাঠান অথবা কাছের অনলাইন বিশেষজ্ঞকে অটো-অ্যাসাইন করুন।',
    step3Title: 'ওয়ারেন্টিসহ নিরাপদ সমাধান',
    step3Desc: 'বাসায় চেক করার পর কোট অনুমোদন করুন, ওটিপি দিয়ে কাজ সম্পন্ন করুন এবং ওয়ারেন্টি পান।',
    latestGuidesTitle: 'সর্বশেষ ফিক্স গাইড',
    latestGuidesSub: 'ঢাকার বাসাবাড়ির অ্যাপ্লায়েন্স যত্নে আমাদের দক্ষ টেকনিশিয়ানদের লেখা গাইড।',
    viewAllGuides: 'সব গাইড পড়ুন',
    ctaTitle: 'আপনি কি টেকনিশিয়ান বা রিপেয়ার শপের মালিক? হোমফিক্সে যোগ দিন',
    ctaSubtitle:
      'আপনার পছন্দের এলাকায় নিয়মিত ভেরিফায়েড কাজ, বিকাশ/নগদ/ব্যাংকে নিয়মিত পে-আউট এবং নিজস্ব পাবলিক প্রোফাইল তৈরি করুন।',
    ctaJoinTech: 'টেকনিশিয়ান হিসেবে যোগ দিন',
    ctaRegisterShop: 'রিপেয়ার শপ নিবন্ধন করুন',
    testimonialsEyebrow: 'ঢাকাবাসীর ভালোবাসা',
    testimonialsTitle: 'গ্রাহকরা যা বলছেন',
    testimonialsSub: 'প্রতিটি রিভিউ এসেছে ভেরিফায়েড ও সম্পন্ন হোমফিক্স বুকিং থেকে।',
    heroRatingCard: 'গড় রেটিং',
    heroEtaCard: 'টেকনিশিয়ান আসছেন',
    heroEtaValue: '১৮ মিনিটে পৌঁছাবেন',
    statsEyebrow: 'সংখ্যায় হোমফিক্স',
    statsTitle: 'প্রতিদিনের মেরামতে ঢাকার ভরসা হোমফিক্স',
    verifiedBooking: 'ভেরিফায়েড বুকিং',
    verified: 'ভেরিফায়েড',
    onlineNow: 'এখন পাওয়া যাবে',
    offline: 'শিডিউল বুকিং',
    bookNow: 'বুক করুন',
    viewProfile: 'প্রোফাইল দেখুন',
    save: 'সেভ',
    saved: 'সেভ করা হয়েছে',
    compare: 'তুলনা',
    comparing: 'তুলনায় যুক্ত',
    share: 'শেয়ার',
    fromPrice: 'শুরু',
    expertsCount: 'জন বিশেষজ্ঞ',
    jobsDone: 'কাজ',
    minReply: 'মি. রেসপন্স',
    filters: 'ফিল্টার',
    clearFilters: 'সব মুছুন',
    sortBy: 'সাজান',
    noResultsTitle: 'এই ফিল্টারে কোনো বিশেষজ্ঞ পাওয়া যায়নি',
    noResultsSub: 'এলাকা পরিবর্তন করুন অথবা ফিল্টার রিসেট করে আবার চেষ্টা করুন।',
    footerBlurb:
      'ঢাকার বাসাবাড়ির অ্যাপ্লায়েন্স, এসি, ইলেকট্রিক্যাল, প্লাম্বিং ও ওয়াই-ফাই রিপেয়ারের বিশ্বস্ত ডিরেক্টরি ও বুকিং প্ল্যাটফর্ম।',
    footerExplore: 'এক্সপ্লোর',
    footerBusiness: 'পার্টনারদের জন্য',
    footerCompany: 'কোম্পানি',
    footerNewsletterTitle: 'আপডেট পান',
    footerNewsletterSub: 'মৌসুমি এসি ও অ্যাপ্লায়েন্স কেয়ার টিপস এবং রেট আপডেট।',
    footerNewsletterPlaceholder: 'আপনার ইমেইল লিখুন',
    footerSubscribe: 'সাবস্ক্রাইব',
    footerRights: 'সর্বস্বত্ব সংরক্ষিত।',
  },
} as const;

export type TranslationKey = keyof typeof DICTIONARY.en;

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage error
    }
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang: setLangState,
      toggleLang: () => setLangState((prev) => (prev === 'en' ? 'bn' : 'en')),
      t: (key: TranslationKey) => DICTIONARY[lang][key],
    }),
    [lang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
