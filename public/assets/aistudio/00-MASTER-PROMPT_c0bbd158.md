# 00 — HomeFix Master Prompt (paste this FIRST into Google AI Studio)

## How to use these files
1. Open Google AI Studio → start a new **Build** app.
2. Attach/upload these files so AI Studio can read them: `01-PRODUCT-SPEC.md`, `02-DESIGN-SYSTEM.md`, `03-BUILD-STEPS.md`. (If uploads are not available, paste their content into the chat when a step needs it.)
3. Paste the **Master Prompt** below as your first message.
4. Then paste the steps from `03-BUILD-STEPS.md` **one at a time**: Step 1, test, Step 2, test, and so on. Do not paste everything at once.
5. Attach screenshots of https://listora.framer.website/ in Step 1 for a close visual match.
6. When something breaks, describe it precisely (page, what you did, what you expected, what happened). Use version history to roll back.

## Reality notes
- AI Studio Build is strong for generating the React front end. Check which features Build mode supports today (it changes often).
- Recommended backend: **Firebase** (Auth with phone OTP, Firestore, Storage, Cloud Functions). Cloud Functions needs the Blaze (pay-as-you-go) plan.
- Auto-reassign timers (move a request to the next technician after 60–90 s) **must run on a server** (Cloud Functions / Cloud Tasks, or a Node server with BullMQ). Mock it first, build the server part before real customers.
- bKash / Nagad need merchant approval. Use Cash on Delivery + a mock online payment first.
- MERN alternative: export the front end to GitHub and replace Firebase with Express + MongoDB + Redis + Socket.io. Keep all data access in a services layer so this swap is easy.

---

## MASTER PROMPT (copy everything below this line)

You are a senior full-stack engineer and product designer. We are building **HomeFix**, a home repair marketplace and directory website + web app for **Dhaka, Bangladesh**.

**What it is:** Customers browse technicians and repair shops, see ratings, prices and reviews, and book services for home appliances and home fixes (AC, refrigerator, washing machine, TV, wifi/router, plumbing, electrical and more). A booking either goes **directly to a chosen technician/shop** (shows up as a new request for them) or is **auto-dispatched to nearby, skilled, available technicians** in waves, with automatic reassignment if nobody accepts in time. It is both a public directory website and a full web app with four role dashboards.

**Stack:** React + TypeScript + Tailwind CSS, React Router, Firebase (Auth with phone OTP, Firestore, Storage, Cloud Functions). Mobile-first and responsive. English and Bangla (i18n, Hind Siliguri font). Currency BDT (৳). PWA-ready.

**Roles and dashboards:** customer, technician, shop (repair shop/company with several technicians), admin. Each has a dashboard at `/dashboard/<role>`.

**Source of truth:** the attached files.
- `01-PRODUCT-SPEC.md`: pages, roles, features, data model, dispatch logic, billing, calendar, security, seed data
- `02-DESIGN-SYSTEM.md`: theme, tokens, components, layout (Listora-inspired)
- `03-BUILD-STEPS.md`: the step-by-step build; I will tell you which step to do

**Rules:**
- Reusable components; clean folder structure; TypeScript types for every entity.
- Role-protected routes; never trust the client for roles, ratings, commission or payment status.
- Loading, empty and error states on every screen; form validation everywhere.
- No hard-coded secrets; configuration through environment variables.
- Keep all data access in a services layer so the backend can be swapped later.
- Seed realistic demo data (Dhaka areas, names, prices in ৳) and demo accounts for all four roles.
- Accessible UI, big touch targets for technician screens.
- Do not remove or break existing features when adding new ones.

**First reply:** give a short plan (folder structure, routes, main components) and wait. Then build only the step I ask for. After each step, list what you built, what is mocked, and what I should test.
