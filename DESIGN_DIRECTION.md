# Design Direction: Charousse (Payload site)

Date: 2026-07-02
Branch: `codex/payload-cloudflare-port`
Mockup: https://claude.ai/code/artifact/f253049c-d58d-4aed-af24-6c15f93d2f11 (label `v3-editoriale-moderne`)

## Status: implemented (2026-07-02)

The direction below is live in `payload-site` (home, calendar, stage detail, static pages,
header/footer, scroll reveal). Two pragmatic deviations from the plan, both intentional:

- **Images use plain `<img>` + a DatoCMS/imgix helper** (`datoImage`/`datoSrcSet` in `lib/site.ts`),
  not `next/image`. DatoCMS is not in `next.config.ts` `remotePatterns`, and the photos move to R2
  later; re-optimizing already-optimized imgix images is wasteful. This leaves 4 ESLint
  `no-img-element` warnings (not errors). Revisit when media migrates to R2.
- **Italics are browser-synthesized** from Cormorant 500 (matches the approved mockup). Adding the
  real Cormorant Garamond Italic woff2 cut to `public/fonts` is a nice-to-have follow-up.

## The direction in one paragraph

Charousse is presented like a magazine feature about a place, not like a booking product. The page is carried by three things only: oversized Cormorant Garamond type, large photographs of the real place, and the site's own French wording. Everything that reads "template" is absent: no cards, no pill buttons, no colored tag chips, no gradient hero with CTA pairs, no sticky blurred nav, no dark multi-column footer. Everything that reads "AI craft costume" is equally absent: no hand-drawn doodles, squiggle underlines, tilted frames or paper textures. The calm comes from scale, whitespace and restraint. Internally we call this register **zen editorial**.

## How we got here (what was rejected)

Three registers were mocked up and reviewed by Matthias:

1. **Faux-handmade** (sketches, wavy underlines, letterhead masthead, tilted prints): rejected. "Fait à la main" meant *not looking AI-generated*, and this decoration is itself an AI tell.
2. **Bare minimal** (plain 720px column, small type, no art direction): rejected as "too simple".
3. **Zen editorial** (this document): approved.

Keep this history in mind when iterating: both failure modes are one careless step away.

## Design principles

1. **The material is the design.** Real photos of Charousse and existing site copy. Never stock imagery, never marketing slogans, never invented "content".
2. **Type does the branding.** The wordmark is just "Charousse" set huge in Cormorant. No logo needed for launch.
3. **One link language.** Navigation and actions are text links (small caps with a terracotta arrow, or in-text underlined links). There are zero buttons on the public site.
4. **Lists, not cards.** Repeated content (stages) is an index with hairline rules. Whole row is one link.
5. **Whitespace is the rhythm.** Sections breathe with `clamp(60px, 10vh, 120px)`-scale padding. When a section feels empty, resist filling it.
6. **Motion is almost invisible.** One fade-up reveal per block, a 1.02 image zoom on hover. Both disabled under `prefers-reduced-motion`. Nothing else moves.
7. **Copy rules** (see also the repo memory): no em/en dashes in user-facing text, no AI clichés, reuse wording already on the site; short plain French, « » guillemets, middots (·) as separators.

## Tokens

Palette (unchanged from the current brand, minus what we drop):

| Token | Value | Use |
| --- | --- | --- |
| `--papier` | `#f5f1e8` | page background |
| `--bande` | `#eee7d7` | full-bleed band behind the stages index |
| `--encre` | `#2a2823` | headings, titles |
| `--texte` | `#45413a` | body text |
| `--estompe` | `#6c685f` | meta, captions, labels (see a11y note) |
| `--terracotta` | `#a8501c` | links, arrows, "complet", accents. The only accent. |
| `--filet` | `#d8d1bf` | hairline rules |

Dropped from the current `styles.css`: `--shadow*` (no elevation anywhere), `--radius*` (images may keep 0–2px, nothing else is rounded), all `--tag-*` colors (no chips), `--brand` bright orange as a large surface (terracotta is used at text weight only), `--brand-deep` as a background (no dark blocks).

Type roles:

- **Display / headings**: Cormorant Garamond 500. Wordmark `clamp(64px, 11.5vw, 132px)` at `line-height 0.95`; section headings `clamp(34px, 4.5vw, 48px)`; stage titles `clamp(23px, 2.6vw, 31px)`.
- **Statements / quotes**: Cormorant 500, `clamp(26px, 3.5vw, 44px)`, `text-wrap: balance`. Quotes in italic. **Add the real Cormorant Garamond Italic cut to `public/fonts`** (400/500); currently italics are browser-synthesized.
- **Body**: Mulish 400, 16.5px, `line-height 1.7`, measure ≤ 46ch in split layouts.
- **Labels / meta**: Mulish 600, 12.5–13px, uppercase, `letter-spacing 0.10–0.14em`, `--estompe`.
- **Captions**: Cormorant italic 17px, `--estompe`.

Layout: content max-width 1200px with `clamp(20px, 4vw, 48px)` gutters; photos break out full-bleed (`width: 100vw; margin-left: calc(50% - 50vw)`, with `overflow-x: clip` on body).

## Page recipes

### Home (`/`)

Top to bottom, as in the mockup:

1. Header: "Charousse" serif left, nav as small-caps text links right, active page underlined in terracotta. Not sticky. Mobile keeps the existing drawer (restyle to paper background, text links, no pills).
2. Hero: oversized wordmark, a hairline rule carrying two labels ("Lieu de stages et de retraites" / "Vallée de Sye et Gervanne · Vercors"), then the valley photo full-bleed, `min(78vh, 700px)`, italic caption right-aligned below.
3. Statement: the existing sentence "Lieu privilégié au coeur de la Nature pour les pratiques de yoga, Qi gong, chant, danse, théâtre, méditation, jeûne, randonnées..." set at statement size, followed by the link "Voir le calendrier des stages".
4. Stages index on the `--bande` full-bleed band: heading + "Tout le calendrier" link, then one row per upcoming stage (max 4): small-caps date range, serif title, meta right ("discipline · organizer"), terracotta arrow revealed on hover; "complet" as an italic terracotta word in the meta, never a badge.
5. Le lieu: 12-col grid. Text (heading + the two existing presentation paragraphs + "Lire la présentation" link) in cols 1–5; house photo cols 6–13; garden photo cols 1–8 pulled up `-70px` to overlap the row above; a caption sentence in the remaining columns. Collapse to a plain stack under 900px (no negative margins on mobile).
6. Pull quote, centered: « Nos salles de travail, nos jardins et nos coeurs vous accueilleront dans l'éveil de notre vallon. »
7. Full-bleed sea-of-clouds photo, then caption left / "Découvrir la vallée" link right.
8. Contact: "Pour venir, séjourner ou proposer un stage, écrivez-nous." at statement size, the email as a large italic serif link. This replaces every CTA on the page.
9. Footer: one small adhesion sentence with an "Adhérer" link, then a single hairline-ruled bottom line: © + association + valley on the left, Instagram · Mentions légales on the right. No columns, no dark background.

### Calendrier (`/calendrier`)

- Same header/footer. Page opens with a big serif "Calendrier" (no dark pagehero block, no kicker slogan).
- Replace the 12 month-pill picker with a continuous index grouped by month: month name as an italic serif subheading, stage rows in the home style but with an extra summary line. Months with nothing are simply not shown; if nothing upcoming at all, one plain sentence plus the email link.
- Keep the current UTC date logic (`prepareStages`, `overlapsMonth`) — only the rendering changes.

### Stage detail (`/stages/[slug]`)

- Big serif title, date range as a small-caps label above it, meta line ("discipline · organizer, complet") below.
- Body: summary as a serif lead, then rich text when migrated. Organizer contact as a plain sentence with links, not a boxed notice.
- "← Retour au calendrier" as a small-caps link.

### Static pages (présentation, tarifs, vallée, etc.)

- Big serif page title + optional statement-size opening sentence, body text at 16.5px in a ~65ch column, photos full-column-width with italic captions. No pagehero band.

## Implementation plan (payload-site)

All frontend-only; nothing changes in Payload collections or the admin.

1. **Fonts**: add `cormorant-garamond-italic-400/500.woff2` to `payload-site/public/fonts`, declare in CSS.
2. **`src/app/(frontend)/styles.css`**: rewrite around the tokens above. Delete shadow/radius/tag-color tokens and the `.stage-mini`, `.mpill`, `.btn`, `.pagehero`, `.insta` blocks. Add: `.label`, `.lien`, `.bleed`, `.ph`, `.stage` row, `.lieu` grid, `.citation`, `.ecrire`, slim `.pied`, `.rv` reveal classes.
3. **`src/components/SiteChrome.tsx`**: non-sticky header, text-link nav, restyled drawer, new slim footer. Keep the focus-trap and inert logic as is.
4. **`src/app/(frontend)/page.tsx`**: restructure into the nine home sections. Hero + fog photos served from the existing DatoCMS URLs for now (`next/image` with `priority` on the hero); swap to R2 when media migrates.
5. **`src/components/CalendarClient.tsx`**: render month-grouped index, drop the pill state machine.
6. **`src/app/(frontend)/stages/[slug]/page.tsx`** and `[slug]/page.tsx` static pages: apply the page recipes.
7. **Reveal animation**: small client component or inline effect using IntersectionObserver, gated on `prefers-reduced-motion`.
8. **Playwright**: update selectors (`.stage-mini`/`.mpill` disappear) and re-run the suite.

Data model note (optional, later): stage rows show "discipline · organizer". Discipline currently comes from the `stageTag()` keyword heuristic; a real `discipline` select field on the Stages collection would be more reliable and admin-friendly.

## Accessibility and performance notes

- `--estompe` on the `--bande` background is ~4.4:1; for the 12.5px uppercase labels on that band use `#5f5b52` (or bump to 13px/600) to clear AA.
- Whole-row stage links: keep the title as the accessible name (aria-hidden the arrow, which is already the case in the mockup).
- Focus states: 2px terracotta outline with offset on every link (already in the mockup CSS).
- The hero image is the LCP: `next/image`, `priority`, explicit dimensions, and keep it ≤ ~150KB at 1600w.
- Reveal animation must never hide content from crawlers or reduced-motion users (they get `.in` immediately).

## Content needed from Michel / Matthias

- Confirm photo captions ("La maison", "Au jardin", "La vallée sous la mer de nuages") and the hero caption.
- Real upcoming stages (the mockup rows are invented placeholders).
- Whether the nav keeps all 8 entries or trims (Plan d'accès and Liens could live in the footer).
- A decision on the JSON-LD address/phone (still open from the Gatsby redesign).
