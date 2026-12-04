# 01 — HomeFix Product Specification

HomeFix is a directory-style website plus booking web app for home appliance and home repair services in Dhaka, with Customer, Technician, Shop and Admin dashboards.

---

## 1. Product summary

Two things in one:
1. **Public directory website:** anyone can browse services, service areas, technicians and shops, see ratings, prices and reviews, and read fix guides.
2. **Booking web app:** customers request a service and the request reaches technicians as a new job.

**Two ways to request**
- **Direct booking:** the customer opens a technician's or shop's profile, picks a time and sends the request to that specific person. They see it as a new request and accept or decline.
- **Instant dispatch (auto):** the customer describes the problem without choosing anyone. The system offers the job to nearby, skilled, available technicians in waves. First to accept gets it. If nobody accepts in time it moves to the next wave, then to admin.

**Four dashboards:** Customer, Technician, Shop (repair shop or company with several technicians), Admin.

---

## 2. Sitemap: every page

### Public website
Home · Explore Experts (filters: service, area, rating, price, availability, verified, shop/individual; sort) · Services (all) · Service detail (description, price list, FAQs, technicians) · Areas (all Dhaka areas) · Area detail · Technician profile · Shop profile · Fix Guides (list + article) · Pricing/Rate card · How it works · About · Contact · FAQ · Join as Technician · Register a Shop · Claim a Profile · Privacy Policy · Terms · Refund and Warranty Policy · 404

### Auth
Login (phone OTP) · Register (choose role) · Verify OTP · Change phone · Onboarding wizard per role

### Customer dashboard `/dashboard/customer`
Overview · Book a Service (wizard) · My Requests (live status) · Request detail (timeline, chat, call, quote approval, invoice) · Saved Technicians · Addresses · Payments and Invoices · Wallet and Credits · Coupons and Referrals · My Appliances (home health card) · Service Plans (AMC) · Warranty Claims · Reviews I Gave · Notifications · Support Tickets · Settings (profile, language, calendar connection, notification preferences)

### Technician dashboard `/dashboard/technician`
Overview (earnings today, jobs, rating, acceptance rate) · Online/Offline toggle · New Requests (accept/decline with countdown) · Active Job (navigation, status steps, OTP start/finish, photos, quote builder) · Schedule (calendar) · Job History · Earnings and Payouts · Wallet · Reviews · Profile and Portfolio · Services and Pricing · Service Areas · Documents and Verification status · Training and Badges · Shop Membership · Notifications · Support · Settings

### Shop dashboard `/dashboard/shop`
Overview · Shop Profile (public page editor) · Staff/Technicians (invite, approve, suspend) · Incoming Requests (assign to staff) · Live Jobs board · Calendar · Services and Rate Card · Parts Inventory · Earnings · Commission and Payouts · Invoices · Reviews · Reports · Documents (trade license) · Settings

### Admin dashboard `/dashboard/admin`
Overview (KPIs) · Live Dispatch Board (map + list) · Manual Assign · Bookings · Customers · Technicians · Shops · Verification Queue · Services and Pricing Manager · Areas Manager · Commission Settings · Payments and Refunds · Payouts · Coupons and Campaigns · Reviews Moderation · Disputes and Tickets · Warranty Claims · Fix Guides CMS · Banners/Homepage Content · Notifications Broadcast · Reports and Analytics · Audit Log · Roles and Staff Accounts · Platform Settings

---

## 3. Roles and permissions

| Capability | Customer | Technician | Shop owner | Admin |
|---|---|---|---|---|
| Browse public directory | Yes | Yes | Yes | Yes |
| Create booking | Yes | No | No | On behalf of customer |
| Accept/decline job | No | Own jobs | Assign to staff | Override |
| See customer phone/exact address | After acceptance | After acceptance | After acceptance | Always |
| Edit own profile | Yes | Yes | Yes (shop and staff) | Any |
| Set prices | No | Within admin limits | Within admin limits | Sets limits |
| Approve technicians | No | No | Reviews own staff docs (platform verifies) | Final approval |
| View finance | Own | Own | Shop | All |
| Moderate reviews/disputes | No | No | No | Yes |

Use Firebase custom claims (or a `role` field plus security rules). Protect every route and every database path by role.

---

## 4. Feature modules (complete list)

### A. Discovery and trust
- Search by service, area, keyword; filters; sort by rating, distance, price, response time
- Technician/shop cards and profiles: photo, bio, years of experience, skills, services with prices, service areas, jobs completed, rating breakdown, reviews with photos, response time, certifications, portfolio gallery, Verified badge, availability, languages
- Save/favorite, share profile link, compare up to 3 technicians, report profile
- Service pages with standard price lists and FAQs; area pages; fix guides with SEO

### B. Booking
- Wizard: service → appliance and brand → problem description → photos/video → address with map pin → Instant or Scheduled slot → Direct (pick technician) or Auto → price estimate → coupon → payment method → confirm
- Visit fee shown upfront; final price after on-site quote
- Reschedule and cancel with a clear policy (free before assignment; fee after technician is en route)
- Repeat last booking in one tap

### C. Dispatch: see section 6

### D. Job execution
- Status steps: Assigned → En route → Arrived → Diagnosing → Quote sent → Quote approved → In progress → Completed
- Start OTP and finish OTP; before/after photos; parts added with price; customer approves quote and extras in-app
- Live status and ETA for the customer; masked call and in-app chat

### E. Payments and billing: see section 7

### F. Reviews and quality
- Two-way ratings; review tags (On time, Polite, Clean work, Fair price); photo reviews; technician reply; admin moderation
- Technician tiers (Bronze, Silver, Gold) from rating, completion and acceptance rate; badges; training

### G. Warranty and support
- Warranty period per service; one-tap warranty claim creates a free revisit
- Support tickets with categories; disputes with evidence upload; refund workflow

### H. Retention and growth
- Referral codes, coupons, wallet credits, loyalty points
- AMC plans (for example yearly AC servicing) with reminders
- My Appliances: brand, model, install date, last service, next service due; automatic reminders
- Corporate/B2B accounts (later)

### I. Communication
- In-app notifications, web push, SMS for OTP and critical alerts, email receipts, WhatsApp share links
- Bangla and English everywhere

### J. Admin and business
- Live board; analytics (bookings, conversion, acceptance rate, time to assign, revenue, commission, repeat rate, top areas, cancellations); CMS; audit log; configurable commission, radius and timeouts; surge toggle

---

## 5. Data model (Firestore collections)

```
users/{uid}            { name, phone, email, role, language, photoURL, status, createdAt, walletBalance, referralCode, referredBy }
addresses/{id}         { userId, label, line, area, lat, lng, notes }
areas/{id}             { name, nameBn, lat, lng, isActive }
services/{id}          { name, nameBn, category, icon, description, basePrice, visitFee, warrantyDays, slaMinutes, faqs[], isActive }
technicians/{uid}      { shopId?, bio, experienceYears, skills[], serviceIds[], areaIds[], location(lat,lng,geohash), isOnline, isVerified, verificationStatus, docs{nidURL,photoURL,certURLs[]}, rating, ratingCount, jobsCompleted, acceptanceRate, completionRate, tier, badges[], priceOverrides{}, bankInfo{method,number}, languages[] }
shops/{id}             { ownerId, name, logo, cover, about, areaIds[], address, tradeLicenseURL, isVerified, rating, ratingCount, staffIds[], serviceIds[], commissionRate }
bookings/{id}          { customerId, technicianId?, shopId?, serviceId, applianceId?, problem, photos[], address{}, mode(direct|auto), type(instant|scheduled), scheduledAt, status, timeline[{status,at,by}], pricing{visitFee,labor,parts[],discount,tax,total}, payment{method,status}, otpStart, otpEnd, createdAt, dispatch{wave,currentOffers[],expiresAt} }
dispatchOffers/{id}    { bookingId, technicianId, wave, sentAt, expiresAt, status(pending|accepted|declined|expired) }
quotes/{id}            { bookingId, items[], total, status(sent|approved|rejected) }
payments/{id}          { bookingId, method, amount, commission, status, trxId, createdAt }
invoices/{id}          { bookingId, number, items[], subtotal, discount, tax, total, pdfURL }
payouts/{id}           { payeeId, payeeType(technician|shop), period, amount, status, method }
reviews/{id}           { bookingId, customerId, technicianId, rating, tags[], comment, photos[], reply, status }
messages/{bookingId}/items/{id} { senderId, text, imageURL, at }
appliances/{id}        { userId, type, brand, model, installDate, lastServiceAt, nextServiceAt }
plans/{id}, subscriptions/{id}   AMC plans and customer subscriptions
coupons/{id}           { code, type, value, minOrder, expiresAt, usageLimit, usedCount }
warrantyClaims/{id}    { bookingId, reason, photos[], status }
tickets/{id}           { userId, bookingId?, category, messages[], status }
guides/{id}            { title, slug, category, areaId?, excerpt, body, cover, readMinutes, publishedAt, status }
notifications/{id}     { userId, title, body, type, link, read, at }
auditLogs/{id}         { actorId, action, target, meta, at }
settings/platform      { commissionRate, searchRadiusKm, offerTimeoutSec, maxWaves, cancellationRules, taxRate }
```

---

## 6. Booking and dispatch logic

**Status flow**
`CREATED → SEARCHING → ASSIGNED → EN_ROUTE → ARRIVED → DIAGNOSING → QUOTE_SENT → QUOTE_APPROVED → IN_PROGRESS → COMPLETED → PAID → REVIEWED`
Side exits: `CANCELLED`, `NO_TECH_FOUND`, `DISPUTED`, `WARRANTY_REVISIT`. Allow only valid transitions, enforced in one service function.

**Direct booking:** one offer goes to the chosen technician (or shop). It expires after a set time (for example 15 minutes for scheduled jobs). If declined or expired, tell the customer and suggest similar technicians or switch to auto dispatch.

**Instant dispatch**
1. Find technicians who are online, verified, offer that service, cover the area, are within 5 km, and have no overlapping job.
2. Score: proximity 35%, rating 25%, acceptance rate 15%, completion rate 10%, skill match 10%, fairness boost 5% (helps technicians who have had fewer jobs today).
3. Send offers to the top 1–3 (wave 1) with a 60–90 second timer. Create `dispatchOffers` records.
4. First accept wins (use a transaction so two technicians cannot both win). Cancel the other offers.
5. No accept: next wave, then widen the radius to 8 km. After the max waves, status `NO_TECH_FOUND` and alert admin for manual assignment.
6. A technician who ignores many offers loses ranking; one who cancels after accepting is penalized.

**Shops:** a request to a shop goes to the shop owner (or an assigned dispatcher), who assigns a staff technician. If not assigned within the time limit, it returns to the open pool.

**Server requirement:** offer timeouts and reassignment run on a server (Cloud Functions + Cloud Tasks/scheduled function, or Node + BullMQ), not in the browser.

---

## 7. Billing, pricing and payments

- **Price structure:** visit/diagnosis fee, labor, parts, discount, tax (if applicable), total. Admin sets min and max price per service; technicians stay inside the range.
- **Quote flow:** technician diagnoses, sends an itemized quote, customer approves in-app. Extra work after approval needs a new approval.
- **Payments:** Cash on Delivery, bKash, Nagad, card (via an aggregator such as SSLCommerz), wallet. COD jobs are marked collected by the technician and commission is settled against the technician wallet. Start with COD plus a mock online payment behind a gateway adapter interface.
- **Commission:** configurable globally and per shop/technician (default 15–25%).
- **Invoices:** auto-generated numbered invoice (PDF) per job, emailed and downloadable; earning statements for technicians and shops.
- **Payouts:** weekly or on-demand to bKash/Nagad/bank, with a minimum balance and admin approval.
- **Refunds and credits:** admin refund workflow, partial refunds, wallet credit.
- **Coupons:** percentage, fixed, first-booking, referral; usage limits and expiry.
- **Reports:** daily cash reconciliation, commission report, outstanding COD balances.

---

## 8. Google Calendar and notifications

**Google Calendar (two stages)**
1. **MVP, no API needed:** on booking confirmation show "Add to Google Calendar" using the Google Calendar event URL template, plus an `.ics` download for Apple/Outlook.
2. **V2, Google Calendar API with OAuth:** customers and technicians connect their Google account. Events are created, updated and deleted automatically when a booking is confirmed, rescheduled or cancelled. Technician busy times can be read so dispatch avoids conflicts. Tokens are stored server-side only (Cloud Functions), never in the browser.

**Notifications**
- Customer: request received, technician assigned, en route (ETA), arrived, quote ready, job complete, payment receipt, review request, service reminders
- Technician: new offer (with countdown), job reminders, payout sent, verification updates
- Admin: no technician found, dispute opened, verification waiting
- Channels: in-app, web push (FCM), SMS (OTP and critical), email receipts. Users can set preferences.

---

## 9. Security, privacy and quality

- Firestore Security Rules: users read/write only their own data; technicians read only offers addressed to them; customers read only their own bookings; admin by custom claim; no client can change `role`, `rating`, `commission` or payment status.
- Hide the customer's phone and exact address from technicians until the job is accepted; mask calls.
- Validate all inputs; rate-limit OTP and booking creation; limit upload size and file types.
- API keys and payment secrets only in Cloud Functions/server environment variables.
- Audit log every admin action; soft-delete instead of hard-delete.
- Privacy Policy, Terms, cookie notice, data export/delete request.
- Performance: image compression, lazy loading, pagination, skeletons. SEO: meta tags, sitemap, clean URLs for service, area, technician and guide pages.

---

## 10. Seed data for the prototype

- **Services:** AC Repair and Servicing, AC Installation, AC Gas Refill, Refrigerator Repair, Washing Machine Repair, TV Repair, Microwave and Oven, Water Purifier and Filter, Geyser/Water Heater, Wifi and Router Setup, CCTV and Networking, Plumbing, Electrical Work, Generator/IPS/UPS/Stabilizer, Fan and Exhaust, Carpentry, Painting
- **Areas:** Dhanmondi, Mirpur, Uttara, Gulshan, Banani, Mohammadpur, Badda, Bashundhara, Malibagh, Rampura, Khilgaon, Motijheel, Farmgate, Tejgaon, Lalmatia, Jatrabari, Shyamoli, Mohakhali
- **Demo data:** 30 technicians, 6 shops, 60 reviews, 40 bookings in different statuses, 10 fix guides, 5 coupons
- **Demo logins:** one each for customer, technician, shop owner, admin
