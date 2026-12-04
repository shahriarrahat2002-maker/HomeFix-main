# 03 — HomeFix Build Steps (paste one at a time into Google AI Studio)

Before Step 1, paste the Master Prompt from `00-MASTER-PROMPT.md`. After each step: test in the preview, fix bugs by describing them precisely, and use version history if something breaks.

Suggested order: 1 → 2 → 3 (public site + live directory), then 4 → 5 → 7 (booking + main dashboards), 6 (server dispatch), 9 → 8 (admin, shop), then 10 → 13.

---

## Step 1 — Design system and public website
*(Attach Listora screenshots.)*

```
Build the design system and the public website using 02-DESIGN-SYSTEM.md. Match the layout and visual style of the attached Listora screenshots but use my brand tokens.

Pages: Home, Explore Experts, Services, Service detail, Areas, Area detail, Technician profile, Shop profile, Fix Guides (list and article), How it works, Pricing/Rate card, About, Contact, FAQ, Join as Technician, Register a Shop, Privacy, Terms, Warranty policy, 404.

Home sections in order: sticky navbar, hero with LIVE badge and stats, search bar (Service + Area + Search) with popular chips, trust row, Explore by Service grid with technician counts, Featured Technicians cards, How it works (3 steps), Latest Fix Guides, stats row, CTA banner for technicians and shops, footer with columns, newsletter and legal links.

Explore page: filters (service, area, rating, price, availability, verified, individual or shop), sort, grid/list toggle, pagination. Technician profile: photo, badges, bio, services with prices, areas, rating breakdown, reviews, portfolio, availability, Book Now and Save buttons. Use realistic Dhaka demo data for now. Mobile first, English and Bangla switch in the navbar.
```

## Step 2 — Auth, roles, database

```
Add Firebase. Implement phone OTP login and registration with role selection (customer, technician, shop owner), a users collection with a role field, role-based route guards, and role-based dashboard redirects.

Create Firestore collections and TypeScript types from section 5 of 01-PRODUCT-SPEC.md. Create a services layer for all reads and writes. Write Firestore Security Rules per section 9: users access only their own data, only admins can change roles, ratings, commission and payment status, technicians only see offers addressed to them, customers only see their own bookings.

Add a seed script that creates the demo data from section 10 and demo accounts for all four roles. Explain how to run it.
```

## Step 3 — Live directory

```
Replace demo data on the public pages with live Firestore data: services, areas, technicians, shops, reviews, guides. Make search and all filters work with pagination and URL query params. Show a technician count per service and area. Add save/favorite (logged-in customers), share link, compare up to 3 technicians, and report profile.
```

## Step 4 — Booking flow

```
Build the customer booking wizard from section 4B of 01-PRODUCT-SPEC.md: choose service, appliance and brand, describe the problem, upload photos, choose or add an address with a map pin, choose Instant or Scheduled slot, choose Direct (a specific technician or shop, when started from a profile) or Auto dispatch, show price estimate and visit fee, apply coupon, choose payment method (Cash on Delivery and a mock online payment), review and confirm.

Create the booking with a status timeline, generate start and finish OTPs, and show a confirmation screen with a live status page. Add reschedule and cancel using the cancellation rules in settings. Add "Add to Google Calendar" link and .ics download on the confirmation screen.
```

## Step 5 — Technician dashboard

```
Build the technician dashboard from section 2 of 01-PRODUCT-SPEC.md: onboarding wizard (profile, skills, services and prices within admin limits, areas, documents upload), verification status, Online/Offline toggle, New Requests with a countdown and accept/decline, Active Job screen (status steps, navigation link to the address, OTP start and finish, before/after photos, itemized quote builder, add parts), Schedule calendar, Job History, Earnings and Payouts, Reviews, Profile and Portfolio editor, Training and Badges, Notifications. Mobile first with big touch targets. Direct bookings must appear here as new requests in real time.
```

## Step 6 — Dispatch and reassign (server logic)

```
Implement dispatch with Firebase Cloud Functions following section 6 of 01-PRODUCT-SPEC.md. Direct bookings create one offer for the chosen technician or shop. Auto bookings find eligible technicians (online, verified, offers the service, covers the area, within the radius, no overlapping job), score them (proximity 35%, rating 25%, acceptance 15%, completion 10%, skill match 10%, fairness 5%), and send offers in waves of up to 3 with a timeout from settings. Use a transaction so only the first accept wins and other offers are cancelled. On timeout move to the next wave, then widen the radius, then mark NO_TECH_FOUND and notify admin. Use Cloud Tasks or a scheduled function for timeouts. Enforce valid status transitions in one function. Comment the code clearly and tell me exactly what to deploy and how to test it.
```

## Step 7 — Customer dashboard

```
Build the customer dashboard: Overview, My Requests with real-time status, Request detail (timeline, technician info, live status, chat, masked call button, quote approval, invoice), Saved Technicians, Addresses, Payments and Invoices, Wallet and Credits, Coupons and Referrals, My Appliances with next-service reminders, Service Plans, Warranty Claims, Reviews, Notifications, Support Tickets, Settings (language, notifications, calendar connection).
```

## Step 8 — Shop dashboard

```
Build the shop dashboard: Overview, public Shop Profile editor, Staff management (invite technicians, approve, suspend), Incoming Requests with assign-to-staff, Live Jobs board, Calendar, Services and Rate Card, Parts Inventory, Earnings, Commission and Payouts, Invoices, Reviews, Reports, Documents (trade license), Settings. A shop request not assigned within the time limit returns to the open dispatch pool.
```

## Step 9 — Admin dashboard

```
Build the admin dashboard: KPI overview, Live Dispatch Board (list and map) with manual assign, Bookings, Customers, Technicians, Shops, Verification Queue (approve/reject with reason), Services and Pricing manager, Areas manager, Commission and platform settings, Payments and Refunds, Payouts, Coupons and Campaigns, Reviews moderation, Disputes and Tickets, Warranty Claims, Fix Guides CMS, Homepage banners, Broadcast notifications, Reports and Analytics (bookings, conversion, acceptance rate, time to assign, revenue, commission, repeat rate, top areas, cancellations), Audit Log, Staff accounts and roles.
```

## Step 10 — Billing, payments, invoices

```
Implement billing from section 7 of 01-PRODUCT-SPEC.md: itemized pricing (visit fee, labor, parts, discount, tax), quote and approval flow, coupons, wallet, Cash on Delivery settlement against the technician wallet, commission calculation from settings, numbered PDF invoices, technician and shop earning statements, payout requests with admin approval, refunds and credits. Prepare a payment gateway adapter interface with a mock provider now, so bKash/Nagad/SSLCommerz can be plugged in later through a Cloud Function.
```

## Step 11 — Calendar, notifications, reviews, chat

```
Add in-app notifications, web push (FCM), and email/SMS hooks via Cloud Functions with templates for every event in section 8 of 01-PRODUCT-SPEC.md. Add two-way reviews with tags, photos, technician reply and admin moderation. Add real-time in-job chat between customer and technician. Then add the optional Google Calendar API integration with OAuth for customers and technicians, with tokens stored server-side only.
```

## Step 12 — Bangla, SEO, polish

```
Complete English and Bangla translations for every screen, with a language switcher that remembers the choice. Add SEO meta tags, Open Graph tags, sitemap and clean URLs for service, area, technician and guide pages. Add skeleton loaders, empty states, error boundaries, toasts, accessibility fixes, image optimization, and a PWA manifest with service worker so technicians can install it on their phones.
```

## Step 13 — Review and harden

```
Review the whole app like a senior engineer. List bugs, missing states, security rule gaps, and places where the client can change data it should not. Fix them. Then write a testing checklist and a deployment guide (Firebase Hosting or Cloud Run, environment variables, Cloud Functions deploy).
```

---

## Testing checklist

- Customer books direct and auto; technician accepts, declines, ignores (timeout); reassign works; admin manual assign works
- Two technicians accept at the same instant: only one wins
- Cancel at each status; reschedule; warranty claim; refund; coupon limits
- OTP start/finish cannot be bypassed; phone and exact address stay hidden before accept
- Try to read or edit another user's data (must fail)
- Slow mobile network and low-end Android devices
- Bangla and English on every screen

## Launch checklist

- Real phone OTP and SMS gateway; bKash/Nagad/SSLCommerz approval
- Business registration and trade license; Terms, Privacy, Refund and Warranty policies live
- Support/ops team ready; technician onboarding process; manual dispatch fallback
- 30–50 verified technicians seeded in 2–3 areas before public orders
- Error monitoring, backups, daily export, budget alerts on Firebase/Google Cloud
