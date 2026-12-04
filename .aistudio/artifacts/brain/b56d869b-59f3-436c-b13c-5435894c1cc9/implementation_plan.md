# HomeFix Dhaka — Master Architecture & Build Plan

HomeFix is a bilingual (English / বাংলা) home repair directory and booking platform for Dhaka, Bangladesh, uniting a public expert directory with four role-based dashboards (Customer, Technician, Shop, and Admin) and dual booking modes (Direct and Instant Auto-Dispatch).

## User Review & Critical Decisions

> [!IMPORTANT]
> **Phased Build Cadence**: Per your Master Prompt, we will wait for your go-ahead before writing code and will build **only the step you ask for** (starting with **Step 1: Design System & Public Website** when you confirm). After every step, we will report what was built, what is mocked, and what to test.

- **Listora Visual Reference**: Your blueprint maps every section of the Listora directory layout to HomeFix using your custom warm brand palette. If you have Listora screenshots to attach when you kick off Step 1, we will align spacing and visual rhythm to them; otherwise we will execute the exact layout map from `02-DESIGN-SYSTEM.md`.
- **Firebase Auth & Server Dispatch Strategy**: AI Studio's Firebase integration provisions Firestore and Google Sign-In automatically; **Phone OTP** and **Firebase Cloud Functions** (needed for unattended 60–90s auto-reassign timers) require Firebase Console enablement and the Blaze plan. We will isolate all auth, data, and dispatch calls behind a clean services layer so Step 1 uses realistic Dhaka demo data, Step 2 wires Firebase + security rules + instant demo-role sign-in alongside OTP flows, and Step 6 provides deployable Cloud Functions plus a testable dispatch simulator.
- **Currency, Localization & Payments**: All prices display in BDT (`৳`) with `tabular-nums`, paired with an English / বাংলা (`Hind Siliguri`) toggle saved to local preferences. Payments start with Cash on Delivery plus a mock online checkout behind a swappable gateway adapter for bKash, Nagad, and SSLCommerz.

---

## 1. Overview & Core Concept

- **What It Does**: Combines an SEO-friendly public marketplace (browse 17 home repair services, 18 Dhaka areas, 30+ verified technicians, 6 repair shops, rate cards, and fix guides) with an end-to-end operational booking app supporting direct technician/shop requests and wave-based instant dispatch.
- **Target Audiences**:
  - **Dhaka Households (Customers)**: Discover vetted experts, compare prices and reviews, book in minutes, track live arrival/OTP milestones, approve quotes, and manage home appliances and warranties.
  - **Independent Technicians**: Toggle availability, receive timed job offers with big mobile-first touch targets, run step-by-step jobs with OTP verification and itemized quotes, and track payouts.
  - **Repair Shops**: Manage public shop storefronts, onboard staff technicians, assign incoming shop bookings, and monitor shop revenue and parts inventory.
  - **Platform Admins**: Oversee live dispatch, manually reassign stalled jobs, verify technician/shop documents, configure commissions/pricing bounds, moderate reviews/disputes, and publish fix guides.
- **Key Value**: Transparent upfront visit fees, verified Dhaka professionals with real service warranties, and zero dropped requests via automatic wave reassignment and admin fallback.

---

## 2. User Experience & Visual Design

### Visual Identity & Theme
- **Aesthetic Direction**: Warm, editorial directory aesthetic inspired by Listora — generous whitespace, clean hairline dividers, unboxed typographic metadata (`·` separators rather than cluttered badge clusters), crisp photography of home-repair specialists, and calm single-elevation cards.
- **Brand Palette Tokens**:
  - `--bg: #FAF8F5` (warm off-white page canvas — 60% neutral field)
  - `--surface: #FFFFFF` & `--sand: #F3E9DC` (crisp cards & warm highlight bands — 30% surfaces)
  - `--ink: #14110F` & `--muted: #6B645E` (high-contrast typography)
  - `--primary: #F2542D` / hover `#D94323` (vivid orange reserved for primary CTAs — 10% accent)
  - `--secondary: #0F5132` (deep green for Verified status and success states, always paired with explicit text labels)
  - `--star: #F5A524`, `--border: #E8E2DA`, `--danger: #D92D20`
- **Typography & Hierarchy**:
  - **English**: `Plus Jakarta Sans` (headings `600–700`, `text-wrap: balance`, body `400–500` at `15–16px` with generous line height).
  - **Bangla**: `Hind Siliguri` with adjusted line-height (`1.65–1.8`) so Bangla diacritics never clip.
  - **Numbers & Currency**: `tabular-nums` on every price (`৳`), rating count, SLA countdown, and dashboard KPI/table figure.
- **Role Dashboard Accents**: Same warm neutral canvas with calmer density (`240px–260px` collapsible desktop sidebar that converts into a thumb-friendly mobile bottom navigation bar) and subtle role accents — Customer (orange), Technician (green, large `>= 44px` touch targets), Shop (slate blue-grey), Admin (deep ink sidebar).

### Key User Flows (Phased Across Steps 1–13)
1. **Directory Discovery (Step 1 & 3)**: Hero search (Service + Dhaka Area) or popular search chip → filtered Explore Experts view (service, area, rating, price level, online status, verified, individual vs. shop, sort, grid/list toggle, pagination) → Technician or Shop profile → Save, Share, Compare (up to 3), or Book Now.
2. **Booking & Dispatch (Step 4 & 6)**: Multi-step wizard (service, appliance/brand, issue + photos, Dhaka address + map pin, Instant vs. Scheduled, Direct vs. Auto, coupon & visit fee breakdown, COD or mock online pay) → Confirmation with Start/Finish OTPs, live status timeline, Google Calendar link, and `.ics` download.
3. **Job Execution & Dashboards (Steps 5, 7, 8, 9)**: Technician accepts timed offer → progresses through `ASSIGNED → EN_ROUTE → ARRIVED → DIAGNOSING → QUOTE_SENT → QUOTE_APPROVED → IN_PROGRESS → COMPLETED → PAID → REVIEWED` → Customer approves itemized quote, chats live, pays, and leaves a tagged review; Shops dispatch to staff; Admins monitor live board and verifications.

---

## 3. Key Product Decisions & Trade-Offs

- **Swappable Services Layer (`services/*`)**
  - *Chosen Approach*: Isolate every data read/write, auth call, booking state transition, and payment operation behind typed service interfaces, starting with deterministic Dhaka seed data in Step 1 and switching to Firestore in Steps 2–3.
  - *Why*: Lets you validate the entire UI immediately in Step 1, connect Firebase cleanly in Step 2, and later swap to a MERN/Express + MongoDB + Socket.io backend without rewriting UI screens.
- **Single Authoritative Booking State Machine**
  - *Chosen Approach*: Centralize all valid booking status transitions (`CREATED` through `REVIEWED`, plus `CANCELLED`, `NO_TECH_FOUND`, `DISPUTED`, `WARRANTY_REVISIT`) and dispatch scoring math (35% proximity, 25% rating, 15% acceptance, 10% completion, 10% skill, 5% fairness) in pure, unit-tested domain modules.
  - *Why*: Prevents invalid client transitions, enables deterministic unit testing, and ensures frontend simulation and Cloud Functions enforce identical rules.
- **Strict Privacy & Security Boundaries**
  - *Chosen Approach*: Mask customer phone numbers and exact street addresses until a technician accepts the job; enforce role-protected route guards and Firestore Security Rules so clients can never tamper with `role`, `rating`, `commission`, or `payment.status`.
  - *Why*: Protects customer safety and marketplace revenue integrity from day one.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture & Module Organization
```
┌─────────────────────────────────────────────────────────────────────────┐
│                       HomeFix React SPA (Vite + TS)                     │
│   Theme Tokens (#FAF8F5 / #F2542D / #0F5132) · i18n (EN / বাংলা) · PWA  │
├──────────────────────────────┬──────────────────────────────────────────┤
│      Public Directory        │         Role-Protected Dashboards        │
│  Home · Explore · Services   │  /dashboard/customer   /dashboard/shop   │
│  Areas · Profiles · Guides   │  /dashboard/technician /dashboard/admin  │
│  Rate Card · Partner · Legal │  + Auth (Phone OTP / Role Onboarding)    │
├──────────────────────────────┴──────────────────────────────────────────┤
│                        Reusable Component System                        │
│  Layout: Navbar (sticky 3-zone), Footer, DashboardShell, MobileTabBar   │
│  Directory: HeroSearch, ServiceCard, ExpertCard, ShopCard, GuideCard,   │
│             FilterDrawer, SortBar, CompareTray, RatingBreakdown         │
│  Workflow: BookingWizard, StatusTimeline, OtpInput, OfferCountdown,     │
│            QuoteBuilder, LiveChat, InvoiceView, MapPinPicker            │
│  Primitives: Modal, Drawer, Toast, Skeleton, EmptyState, ErrorBoundary  │
├─────────────────────────────────────────────────────────────────────────┤
│                   Domain Logic & Swappable Services Layer               │
│  bookingStateMachine · dispatchScoring · pricingEngine · i18n           │
│  authService · directoryService · bookingService · billingService       │
│  notificationService · calendarService (URL/.ics + optional OAuth)      │
├─────────────────────────────────────────────────────────────────────────┤
│                     Backend & Persistence Adapters                      │
│  Step 1: Dhaka Seed Store (30 techs, 6 shops, 17 services, 18 areas)    │
│  Step 2+: Firebase Auth · Firestore + Security Rules · Storage          │
│  Step 6+: Cloud Functions (Wave Dispatch, Timeouts, Payments, Alerts)   │
└─────────────────────────────────────────────────────────────────────────┘
```

### Complete Route Map
- **Public Website**:
  - `/` (Home), `/explore` (Explore Experts with URL query filters)
  - `/services`, `/services/:slug` (Service detail, rate card, FAQs, matching experts)
  - `/areas`, `/areas/:slug` (Dhaka area directory & local experts)
  - `/technicians/:id` (Technician profile), `/shops/:id` (Shop profile)
  - `/guides`, `/guides/:slug` (Fix Guides list & editorial article)
  - `/pricing`, `/how-it-works`, `/about`, `/contact`, `/faq`
  - `/join-technician`, `/register-shop`, `/claim-profile`
  - `/privacy`, `/terms`, `/warranty-policy`, `*` (404)
- **Auth & Booking**:
  - `/login`, `/register`, `/verify-otp`, `/onboarding`
  - `/book` (Customer booking wizard; accepts `?service=`, `?technician=`, `?shop=`, `?area=`)
- **Role Dashboards** (protected by role guard + redirect):
  - `/dashboard/customer/*` (overview, requests, request detail, saved, addresses, payments, wallet, coupons, appliances, plans, warranty, reviews, notifications, support, settings)
  - `/dashboard/technician/*` (overview, requests, active job, schedule, history, earnings, wallet, reviews, profile, services, areas, documents, badges, shop, notifications, support, settings)
  - `/dashboard/shop/*` (overview, profile, staff, requests, live jobs, calendar, services, inventory, earnings, payouts, invoices, reviews, reports, documents, settings)
  - `/dashboard/admin/*` (overview, dispatch board, bookings, customers, technicians, shops, verification queue, services, areas, commissions, payments, payouts, coupons, reviews, disputes, warranty, guides CMS, banners, broadcasts, analytics, audit log, staff, settings)

### Core Data Entities (Firestore Collections)
`users`, `addresses`, `areas`, `services`, `technicians`, `shops`, `bookings`, `dispatchOffers`, `quotes`, `payments`, `invoices`, `payouts`, `reviews`, `messages/{bookingId}/items`, `appliances`, `plans`, `subscriptions`, `coupons`, `warrantyClaims`, `tickets`, `guides`, `notifications`, `auditLogs`, and `settings/platform`.

### Step-by-Step Build Roadmap
1. **Step 1**: Design system, EN/বাংলা i18n, Dhaka seed data, and all public website pages (Home, Explore, Services, Areas, Profiles, Guides, Partner, Legal, 404).
2. **Step 2**: Firebase provisioning, typed Firestore schema & security rules, auth + role guards, and seed script with 4 demo role accounts.
3. **Step 3**: Live Firestore directory wiring, URL-synced filters/pagination, favorites, share, compare (up to 3), and profile reporting.
4. **Step 4**: Multi-step Booking Wizard (Direct & Auto), OTP generation, reschedule/cancel rules, live status page, Google Calendar link & `.ics` download.
5. **Step 5**: Technician Dashboard (onboarding, Online/Offline, timed requests, Active Job with OTP/photos/quotes, schedule, earnings).
6. **Step 6**: Wave-based dispatch engine & Cloud Functions (scoring, atomic accept transaction, timeout waves, radius widening, admin fallback).
7. **Step 7**: Customer Dashboard (live tracking, chat, masked call, quote approval, appliances, AMC plans, warranty claims, referrals).
8. **Step 8**: Shop Dashboard (staff management, incoming request assignment with fallback, live board, parts inventory, payouts).
9. **Step 9**: Admin Dashboard (KPIs, Live Dispatch Board + manual assign, verification queue, pricing/commission controls, CMS, analytics, audit log).
10. **Step 10**: Billing, COD wallet settlement, commission engine, numbered PDF invoices, payouts, refunds, and swappable payment gateway adapter.
11. **Step 11**: Notifications (in-app, FCM, SMS/email hooks), two-way reviews with moderation, real-time job chat, and optional Google Calendar OAuth.
12. **Step 12**: Complete Bangla translations, SEO/OpenGraph/sitemap polish, accessibility audit, and PWA installability.
13. **Step 13**: Security rules red-team audit, edge-case hardening, testing checklist, and deployment guide.
