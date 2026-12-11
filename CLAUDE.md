# Rantau UK — WEB '26 hackathon site

Single-page landing site for **Rantau UK**, a FICTIONAL Malaysian diaspora network invented for the WEB '26 hackathon (BPN UK & Eire × Association of Malaysian Engineers). Judged on: visual design 25%, UX/navigation 20%, functionality/responsiveness 20%, brief & content 20%, Lighthouse (performance, accessibility, best practices, SEO) 15%.

Deadline: **14 Dec 2026, 23:59 UK time** (= 15 Dec 07:59 Malaysia time). The last git commit is checked. Never commit or push after the deadline.

## Source of truth
- ALL text comes from `src/data/content.json`. Import it and render from it. Never retype, paraphrase, shorten, "improve" or invent copy. No lorem ipsum, no extra fake stats, testimonials, people or events.
- Every content field must appear on the page, including `optional_extras` (testimonials, get_involved), `contact`, `footer`, `about.full_name_malay`, `about.name_meaning`, `about.chapters`, every milestone, every committee member (name, role, hometown, uk_base, bio, quote), every programme item, every ticket.
- Fields that are instructions, not content, are NOT displayed: anything starting with `_`, `image_prompt(s)`, `avatar_prompt`, `icon_hint`, `href`, `brand_suggestions`, `dates.start/end/timezone`. Use them to guide visuals and behaviour.
- Run `npm run check:content` after `npm run build`. It must report 0 missing.

## Hard rules from the brief (breaking these can disqualify)
- Visible label on the page: **"Demo content — fictional organisation"** (e.g. a slim top bar or fixed badge, readable on mobile).
- Do NOT use the real BPN UK name or logo, official crests, government seals or the Jata Negara. Design an original Rantau UK logo (inline SVG).
- English site. Malay words in the content stay as they are. No language toggle needed.
- Frontend only. No backend, database, analytics or third-party form services. Buttons (Get tickets, Join, Volunteer, Apply for a stall) scroll to a section or open an accessible mock form/modal that shows a success message. Never store or send personal data (no localStorage of form input, no network requests).
- Social links: show the handles as text and link them to `#`. No real accounts, ticketing sites or organisations.
- Riverside Fields is fictional: no embedded map of a real place. Use an illustrated/SVG placeholder map.
- Times are UK time (Europe/London). Festival: Sat 12 – Sun 13 June 2027, 11:00–21:00 (that is BST, UTC+1). If a countdown is built, target 2027-06-12T11:00:00+01:00.
- Images: our own SVG/illustrations, AI-generated or royalty-free only. No photos of real, identifiable people.

## Stack
- Astro (static output) + plain CSS with custom properties (scoped `<style>` in components). No UI kit, no Tailwind component templates, no jQuery.
- Minimal client JS: only for nav state, mobile menu, modal, tabs for the 2-day programme, and subtle scroll reveals. Prefer CSS. Respect `prefers-reduced-motion`.
- Deployed on Vercel from GitHub (`main` branch auto-deploys).

## Page structure (one page, anchor nav)
Header/nav → Hero (`#top`) → About (`#about`) → History timeline (`#history`) → Vision & Mission (`#vision`) → Committee (`#committee`) → Festival Rantau 2027 (`#festival`, with `#tickets`, `#volunteer`, `#stalls` anchors) → Testimonials → Get involved (`#join`) → Contact → Footer.
- Sticky header with active-section highlighting; mobile menu that traps focus and closes on Esc/link click.
- Smooth scroll with `scroll-margin-top` so headings are not hidden under the header.

## Design direction — avoid "AI slop"
Use the frontend-design skill. Commit to ONE clear concept and execute it with restraint. The site should feel made by Malaysians for Malaysians in Britain: warm, proud, a little playful, never corporate.

Motifs to draw from (pick a few, do them well): songket/batik geometry as SVG patterns or dividers, wau kite shapes, bunga raya, kampung house roof lines, string lights / pasar malam warmth, Jalur Gemilang colours used sparingly. Palette ideas in the JSON (navy #0B1033, yellow #F5C400, red #B4182D, off-white #F5F6FA) may be adapted.

Banned (these read as generic AI output):
- Purple/blue gradient blobs, glassmorphism cards everywhere, neon glows, generic "aurora" backgrounds.
- Inter/Roboto/Poppins as the only typeface. Pick a characterful display face + a readable text face (self-hosted, max 2 families, `font-display: swap`, subset/woff2).
- Emoji as icons, generic stock icon sets used without thought, sparkle ✨ decorations.
- Identical rounded cards in 3-column grids for every section. Vary layouts: the timeline, the committee and the festival should each have their own shape.
- Centered hero with a gradient headline + two pill buttons + floating mockup.
- Filler copy like "Empowering communities through innovation".
- Animations on everything. Motion must have a purpose (reveal the timeline, kite drifting in hero, lights turning on at "Pasar Malam").

## Performance, accessibility, SEO (Lighthouse target ≥ 95 in every category, mobile)
- Images: AVIF/WebP via Astro `<Image>`, correct `width`/`height`, `loading="lazy"` below the fold, hero image ≤ 150 KB or use SVG. Committee avatars small (≤ 30 KB each) or illustrated/SVG.
- No layout shift (CLS < 0.1), no render-blocking third-party scripts, no large JS bundles.
- Semantic HTML: one `<h1>`, ordered headings, `<nav>`, `<main>`, `<section aria-labelledby>`, `<footer>`. Skip link.
- Colour contrast WCAG AA (watch yellow-on-white and text on photos). Visible focus styles. All interactive elements keyboard-usable. Alt text on meaningful images, `alt=""` on decorative ones.
- `<title>`, meta description, `lang="en"`, Open Graph tags, favicon, `robots.txt`. Links have descriptive text.
- Test at 360px, 768px, 1280px and 1920px widths. No horizontal scroll at 360px.

## Workflow
- Plan first, then build one section at a time. After each section: `npm run build`, fix errors, then commit with a clear message.
- Keep `AI-LOG.md` updated with a short note of what Claude built per session (useful for the "effective use of AI" criterion).
- Don't add dependencies without a reason. Don't delete `src/data/content.json` or edit its text.
