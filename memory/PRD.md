# Raman Green EV Pvt Ltd — Landing Page

## Original Problem Statement
Landing page for Raman Green EV Pvt Ltd to display EV models and grow brand visibility. Should include a scroll-triggered video effect using two uploaded product videos, then a models showcase.

## Product Requirements
- Single-page landing site (React + FastAPI + MongoDB)
- Green + white brand aesthetic (Forest Green #064E3B, Accent #059669)
- Cabinet Grotesk (display) + Manrope (body) typography
- Sections: Hero (scroll-scrubbed video) + Models + About + Contact + Footer
- Working contact form persisted to MongoDB

## Personas
- Prospective customers (Indian urban commuters exploring EVs)
- Dealers / distributors seeking partnership
- Investors / press evaluating brand

## Core Requirements
- Cinematic scroll-scrubbed hero: 300vh wrapper, sticky video, currentTime tied to scroll progress via Framer Motion (rAF-throttled to avoid range-request thrash)
- 6 model cards (RGE-01, RGE-02, RGE-03, RGE-04 scooters + SX-5 Passenger, SX-5 Cargo 3-wheelers)
- About section with 3 pillars + looping ambient video + manufacturing photo collage
- Contact section: form (name, email, phone, interested_model, message) + info cards (phone, email, address)
- Backend endpoints under /api: `/`, `/status` (existing), `/contact` (POST + GET)

## What's Been Implemented (2026-12-04)
- Backend `/api/contact` POST + GET with Pydantic validation (email, phone regex, min lengths); persisted in `contact_inquiries` MongoDB collection
- Frontend landing at `/` with Navbar, ScrollVideoHero, ModelsSection, AboutSection, ContactSection, Footer
- Sonner toasts for contact form success/error
- Design tokens applied in index.css (green + white palette, Cabinet Grotesk + Manrope fonts)
- 100% backend + frontend tests passing (iteration_1)

## Known Environment Note
- Video playback in Playwright's default Chromium fails (no H.264 codec). Works in real Chrome/Safari/Firefox.

## Backlog / Next Actions
- P1: Email notification on new inquiry (via Resend)
- P1: Admin dashboard route to view submitted inquiries
- P2: Individual model detail pages (specs, gallery, brochure download)
- P2: Test-ride booking calendar
- P2: Multi-language (Bengali + Hindi) toggle
- P2: SEO metadata + Open Graph tags + sitemap

## Iteration 2 (2026-12-04)
- Added `/admin` page (React) with passcode gate → lists inquiries, stats cards, search, detail modal with mailto/tel reply
- Added backend `/api/admin/inquiries` guarded by `Authorization: Bearer <ADMIN_PASSCODE>` header (env-based passcode `ramangreen2026`)
- Added full SEO + Open Graph + Twitter card meta tags + Organization JSON-LD structured data to `frontend/public/index.html`
- Verified admin flows manually via screenshot (login → dashboard with 6 inquiries → detail modal → mailto action)

## Admin credentials
- Passcode: `ramangreen2026` (stored in `/app/backend/.env` as `ADMIN_PASSCODE`, tracked in `/app/memory/test_credentials.md`)

## Iteration 3 (2026-12-04)
- Backend `/api/admin/inquiries` now paginated + searchable: query params `page` (default 1), `page_size` (default 20, max 200), `q` (matches name/email/phone/message/model, case-insensitive)
- Returns `{ items, total, page, page_size, total_pages }`
- New `/api/admin/inquiries/export.csv?q=` streams a CSV attachment of all matching inquiries (respects same filter as list, no pagination)
- Frontend Admin page updated: debounced search box (350ms), page-size selector (10/20/50/100), Prev / Next / "Page X of Y" pagination, "Export CSV" button in header
- Verified end-to-end via seeded data (36 total inquiries, 2 pages at size 20)

## Iteration 4 (2026-12-04)
- Rate limit `POST /api/contact` at 5/hour per client IP (slowapi in-memory storage)
- Inquiry status labels: `new` | `contacted` | `converted` with per-status counts on list endpoint
- Date-range filter (`date_from`, `date_to` ISO 8601) on list + CSV export endpoints; CSV now includes a Status column
- Bulk delete: `POST /api/admin/inquiries/bulk-delete {ids:[...]}` + single `DELETE /api/admin/inquiries/{id}`
- Full model CRUD + reorder:
  - Public `GET /api/models` (active only, sorted by position)
  - Admin `GET/POST/PATCH/DELETE /api/admin/models` + `POST /api/admin/models/reorder`
  - Idempotent seed of 6 default vehicle models on first startup
- New `/admin/models` React page: add/edit/delete/hide/toggle-active/reorder via up-down arrows, with live preview card
- Landing page `ModelsSection` + contact form dropdown now read from `/api/models`
- Testing agent: 100% pass (14 backend pytests + full Playwright UI walkthrough)
