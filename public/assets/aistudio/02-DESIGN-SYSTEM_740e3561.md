# 02 — HomeFix Design System (Listora-inspired)

Reference: https://listora.framer.website/ (a directory template). Use it as a **layout and feel** reference only. HomeFix has its own brand and content. For the closest visual match, attach screenshots of the Listora page and say: "Match this layout and visual style, but use my brand tokens."

## 1. Layout map: Listora → HomeFix

| Listora section | HomeFix version |
|---|---|
| Nav: Explore, Categories, Locations, Guides, For Business, Add Listing | Find Experts, Services, Areas, Fix Guides, For Technicians and Shops, Join as Technician |
| Hero: big headline, LIVE badge, "12K+ listings across 150+ cities", short intro | "Trusted home repair experts across Dhaka", LIVE badge, "500+ verified technicians across 20+ areas", short intro |
| Search bar: Category + Location + Search; "Popular searches" chips | Service + Area + Search; chips: AC Repair, Fridge, Wifi, Plumbing |
| Trust row: Curated, Verified and Trusted, Real Reviews, Always Updated | Verified Technicians, Upfront Pricing, Real Reviews, Service Warranty |
| "Explore by Category" grid with listing counts | "Explore by Service" grid with technician counts |
| "Featured Listings" cards: category tag, name, ★ rating (count) · price level, location, tagline | "Featured Technicians" cards: specialty tag, name, ★ rating (count) · price level, area, tagline |
| "Latest Guides" cards: category · city, title, excerpt, read time · date; "View All Guides →" | "Latest Fix Guides" cards, same structure |
| Stats row: listings, users, cities, positive reviews | Jobs done, happy customers, areas covered, positive reviews |
| CTA banner with photo: "Add Your Business" | "Are you a technician or shop? Join HomeFix" |
| Footer: brand blurb; Explore / For Business / Company columns; newsletter "Stay in the loop"; © line; Privacy, Terms | Same structure with HomeFix links |

Extra Listora pages to mirror: Explore (all listings), Categories, Locations, Guides, Add Listing, Claim Listing, Pricing, About, Contact, FAQ, Privacy Policy, Terms of Service.

## 2. Brand tokens

```css
:root {
  --bg: #FAF8F5;          /* warm off-white page background */
  --surface: #FFFFFF;     /* cards */
  --ink: #14110F;         /* main text */
  --muted: #6B645E;       /* secondary text */
  --primary: #F2542D;     /* main action, orange */
  --primary-hover: #D94323;
  --secondary: #0F5132;   /* verified, success */
  --sand: #F3E9DC;        /* soft highlight sections */
  --star: #F5A524;
  --border: #E8E2DA;
  --danger: #D92D20;
  --radius-card: 20px;
  --radius-pill: 999px;
  --shadow-card: 0 6px 24px rgba(20,17,15,0.06);
}
```

- **Fonts:** Plus Jakarta Sans (English), Hind Siliguri (Bangla). Headings 600–700, body 400–500. Generous line height, especially for Bangla.
- **Spacing:** 8px grid, wide section padding (80–96px desktop, 48px mobile), max content width ~1200px.
- **Shapes:** 16–24px rounded cards, pill buttons/chips/search bar, soft shadows, thin borders.
- **Imagery:** large, warm photos of technicians at work and clean homes; rounded corners; avoid stock-looking clutter.
- **Dark mode:** optional later.

## 3. Components to build once and reuse

- Navbar (sticky, blurred background, language switch, login/avatar menu), Footer
- Hero with LIVE badge, stats and the Search bar (Service select + Area select + Search button)
- Chip (popular searches, filters, tags), Badge (Verified, tier, Online dot)
- Rating stars with count, Price-level indicator (৳, ৳৳, ৳৳৳)
- Service card (icon, name, technician count), Technician card, Shop card, Guide card, Review card, Stat tile
- Filter sidebar/drawer, Sort dropdown, Pagination, Grid/List toggle
- Booking wizard (stepper), Status timeline, OTP input, Countdown timer (offer expiry)
- Dashboard shell: sidebar (collapses to bottom tab bar on mobile), top bar with notifications, KPI cards, data tables with filters, charts, empty states
- Modal, Drawer, Toast, Skeleton loader, Empty state, Error boundary, File/photo uploader, Map picker

## 4. UX principles

- Mobile first. Technician screens use large buttons and minimal typing.
- Show price and warranty early; never surprise with fees.
- Every list has loading, empty and error states.
- Status is always visible (timeline, color-coded badges).
- Bangla and English must both look right (check text length and font).
- Accessible: contrast, focus states, labels, keyboard navigation.

## 5. Dashboard look

Same brand, calmer: white cards on `--bg`, orange only for primary actions, green for success/verified, clear tables and KPI cards. Role accent small: customer (orange), technician (green), shop (blue-grey), admin (ink/dark sidebar).
