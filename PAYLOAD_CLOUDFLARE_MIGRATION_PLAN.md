# Payload + Cloudflare Migration Plan

Date: 2026-07-01
Branch: `codex/payload-cloudflare-port`

## Goal

Port Charousse from the current Gatsby + DatoCMS setup to a Cloudflare-hosted application built with:

- Next.js for the public site
- Payload CMS for the admin section and content/data models
- Cloudflare Workers for hosting
- Cloudflare D1 for database storage
- Cloudflare R2 for images and uploaded media
- Stripe Checkout for online payments
- Brevo for transactional email

This branch should first prove the platform and workflow before replacing the current site.

## Current Site

The current app is a Gatsby static site backed by DatoCMS. Dato is used for:

- Generic page content blocks
- Homepage background image
- Stage calendar data
- Social profile links
- Site metadata/favicon data
- Image hosting and imgix transforms

The public UI is relatively small and should be portable, but the data model and hosting model will change substantially.

## Target Architecture

```txt
Visitor
  -> Cloudflare Worker
    -> Next.js public pages
    -> Payload local API
      -> D1 database
      -> R2 media bucket
      -> Stripe API
      -> Brevo API

Admin
  -> /admin
    -> Payload admin UI
    -> D1 database
    -> R2 uploads
```

Expected routes:

- `/`
- `/presentation`
- `/calendrier`
- `/stages/[slug]`
- `/tarifs`
- `/adhesion`
- `/vallee`
- `/plan`
- `/liens`
- `/contact`
- `/admin`
- `/api/stripe/webhook`

## Strategy

Start with a parallel app inside this repository, then swap over only after the new stack is proven.

Preferred initial location:

```txt
payload-site/
```

This keeps the Gatsby site intact while the Payload/Cloudflare version is built and tested.

## Phase 1: Platform Spike

Objective: prove Payload runs correctly on Cloudflare Workers with D1 and R2.

Tasks:

- Scaffold a Payload + Cloudflare D1 app in `payload-site/`
- Configure local development
- Configure Payload admin at `/admin`
- Configure D1 database adapter
- Configure R2 media storage adapter
- Add a minimal `media` collection
- Add a minimal `stages` collection
- Deploy or dry-run build for Cloudflare Workers

Exit criteria:

- Admin login page loads
- Admin user can be created locally
- A stage can be created and read back from D1
- An image can be uploaded to R2 or the local equivalent
- Public page can read stage data from Payload

## Phase 2: Content Model

Objective: represent the current DatoCMS content model in Payload, with room for bookings and payments.

Collections:

- `users`
- `media`
- `pages`
- `stages`
- `organizers`
- `bookings`
- `payments`
- `socialProfiles`

Globals:

- `siteSettings`
- `homeSettings`
- `navigation`

Initial fields:

### `media`

- `alt`
- `caption`
- uploaded image/file
- generated image sizes if supported cleanly on Cloudflare

### `pages`

- `title`
- `slug`
- `seoTitle`
- `seoDescription`
- `contentBlocks`
- `status`

Supported blocks:

- text/rich text
- image
- slideshow/gallery
- callout
- button/link

### `stages`

- `title`
- `slug`
- `summary`
- `description`
- `startDate`
- `endDate`
- `mainImage`
- `gallery`
- `organizer`
- `price`
- `depositAmount`
- `capacity`
- `status`
- `enableOnlinePayment`
- `seoTitle`
- `seoDescription`

Stage statuses:

- draft
- published
- full
- cancelled
- archived

### `organizers`

- `name`
- `email`
- `phone`
- `website`
- `bio`

### `bookings`

- `stage`
- `firstName`
- `lastName`
- `email`
- `phone`
- `message`
- `quantity`
- `status`
- `stripeCheckoutSessionId`
- `payment`

Booking statuses:

- pending
- awaitingPayment
- paid
- cancelled
- refunded

### `payments`

- `booking`
- `provider`
- `stripePaymentIntentId`
- `stripeCheckoutSessionId`
- `amount`
- `currency`
- `status`
- `rawEventId`

## Phase 3: Public Site Port

Objective: port the existing Gatsby UI to Next.js while preserving the current public experience.

Tasks:

- Port global layout, navigation, footer, and SEO metadata
- Port Sass styles or convert gradually if needed
- Port homepage
- Port calendar page
- Add stage detail pages at `/stages/[slug]`
- Port static pages from the current Gatsby routes
- Replace Gatsby `Link` usage with Next `Link`
- Replace Gatsby/React Helmet metadata with Next metadata
- Replace Dato image helpers with Payload/R2 image helpers
- Preserve current URLs and French content

Exit criteria:

- Current top-level pages render in the new app
- Calendar shows upcoming stages
- Stage detail pages render from Payload
- Navigation and mobile drawer work
- SEO metadata exists for key pages

## Phase 4: Payments

Objective: add a minimal, reliable payment path without storing card data.

Preferred approach:

- Use Stripe Checkout
- Create checkout sessions server-side
- Store booking as pending before redirect
- Confirm payment via Stripe webhook
- Update booking/payment status in Payload after webhook verification

Routes:

- `POST /api/bookings`
- `POST /api/stripe/checkout`
- `POST /api/stripe/webhook`

Exit criteria:

- Visitor can start a test booking
- Stripe Checkout opens in test mode
- Webhook updates booking status
- Duplicate Stripe webhook events are ignored safely
- Admin can see bookings and payment status

## Phase 5: Email

Objective: send useful transactional emails through Brevo.

Initial emails:

- Admin notification for new booking request
- Visitor confirmation after booking request
- Visitor payment confirmation after successful Stripe payment

Exit criteria:

- Emails are sent from server-side code only
- Brevo API key is stored as a Cloudflare secret
- Failures are logged without breaking payment confirmation

## Phase 6: Content Migration

Objective: move content out of DatoCMS only after the new model is stable.

Options:

- Manual re-entry for small content sections
- Scripted export/import for stages and media
- Mixed approach: script stages, manually polish pages

Tasks:

- Export Dato page content
- Export Dato stage data
- Download or transfer media assets
- Import media into R2/Payload
- Import stages and organizers
- Rebuild pages in Payload admin
- Compare current and new pages manually

Exit criteria:

- All current public pages have equivalent content
- All upcoming stages are present
- Images render correctly
- DatoCMS can remain read-only until final cutover

## Phase 7: Deployment And Cutover

Objective: deploy safely without losing the current production site.

Tasks:

- Configure Cloudflare project and secrets
- Configure D1 database
- Configure R2 bucket
- Configure custom domain preview
- Add redirects if any URL changes
- Verify sitemap and robots.txt
- Verify Stripe webhook endpoint
- Verify Brevo email sending
- Run production smoke test
- Switch DNS only after approval

Rollback:

- Keep current Gatsby deployment active until the new site is accepted
- Keep DatoCMS content unchanged until final cutover
- Repoint DNS to the previous deployment if needed

## Cost Assumptions

Expected low-cost setup:

- Cloudflare Workers Paid: about USD 5/month for production
- D1: likely included for this traffic level, with usage-based overages
- R2: likely free at small media volume, with cheap storage overages
- Brevo: free initially if email volume stays low
- Stripe: no monthly fee, per-transaction fees

Costs should be rechecked before production cutover.

## Key Risks

- Payload on Cloudflare/D1 may expose compatibility issues once real collections, uploads, and webhooks are added
- D1 is SQLite-based, not Postgres; complex relational behavior may need careful testing
- Image processing on Cloudflare may differ from the current Dato/imgix setup
- Payment and booking flows need stronger testing than static content pages
- Email delivery requires domain authentication and deliverability setup

## Fallback Options

If Cloudflare D1 becomes a blocker:

- Keep Payload and move the database to Postgres on Neon or Supabase
- Host the app on Railway or Render with Postgres
- Use Cloudflare only for DNS/CDN/R2

If Payload itself becomes too heavy:

- Use Next.js with a lighter custom admin
- Use DatoCMS for content and add a separate bookings/payments backend
- Use Supabase for bookings/payments while keeping DatoCMS for pages

## First Implementation Checklist

- [x] Scaffold `payload-site/` from the Payload Cloudflare D1 template
- [x] Confirm local dev server works
- [x] Confirm `/admin` loads
- [ ] Create first admin user
- [x] Add `media`, `organizers`, and `stages` collections
- [ ] Create one stage through the admin UI
- [x] Render one public stage page from Payload data
- [x] Configure R2 uploads
- [x] Match the Payload frontend shell to the current Gatsby UI/UX
- [x] Add temporary top-level page routes so the current navigation does not 404
- [ ] Add minimal booking collection
- [ ] Add Stripe test checkout route
- [ ] Add Stripe webhook route
- [ ] Add Brevo test email helper
- [ ] Decide whether D1 is acceptable for production

## UI/UX Port Notes

The Payload frontend now mirrors the Gatsby visual system for the public shell:

- Sticky cream navigation with the current Charousse menu
- Mobile drawer navigation
- Large photo hero using the current Dato background image as a temporary bridge
- Serif headings and Mulish body text from local font files
- Cream content sheets, stage preview cards, calendar cards, activity tags, and dark footer

Temporary static routes exist for the current top-level navigation. Their copy is intentionally
minimal until the real page/body/media model is migrated into Payload.

## Definition Of Done For The Spike

The migration is worth continuing if this branch proves:

- Payload admin works on the chosen Cloudflare runtime
- D1 handles the content and booking models cleanly
- R2 uploads are usable from the admin UI
- A public stage page can be rendered from Payload content
- A Stripe test payment can update a booking record
- Brevo can send a server-side transactional email

If any of those fail, decide whether to switch only the weak part, such as D1 to Postgres, before porting the full website.
