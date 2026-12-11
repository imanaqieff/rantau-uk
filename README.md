# Rantau UK — WEB '26 hackathon demo

> **Fictional organisation.** Rantau UK is an invented Malaysian diaspora network made up for the
> WEB '26 hackathon. The people, quotes, figures, events, email addresses and social handles on the
> site are demo content from the brief's `content.json`. This site is a hackathon demo, not a real
> service, and it is not linked to any real organisation.

**Live site:** https://rantau-uk-nine.vercel.app

## What it is

A one-page site for Rantau UK, "Far from home, close at heart." It has the five required sections
(About, History, Vision & mission, Committee, Festival Rantau 2027), plus testimonials, ways to get
involved and contact details. Every piece of text comes from `src/data/content.json`, which has not
been edited. A "Demo content — fictional organisation" label is always on screen.

## Design: concept B, "Surat dari Rantau" (letters from abroad)

The page reads as airmail sent home from Britain. The fonts are Young Serif and Libre Franklin, and
the colours come from the airmail stripe: navy, red and stamp yellow on blue-white paper.

- **Hero and About:** an envelope with a LONDON 1998 postmark and a wau kite stamp, then a ruled letter.
- **History:** eight perforated stamps on an airmail route.
- **Vision & mission:** a letter, a customs declaration and rubber stamps.
- **Committee:** postcards with initials stamps instead of photos.
- **Festival:** the one navy "night" section, with string lights, a postcard map of the fictional
  Riverside Fields, a two-day programme and tear-off tickets.
- **Forms:** mock forms sent as letters and stamped "Posted!".

## Tech stack

- [Astro](https://astro.build) 7 builds a static site, with no server adapter, API routes or functions.
- Plain CSS with custom properties is scoped to each component. There's no UI kit or CSS framework.
- A little vanilla JavaScript (no libraries) runs the nav, mobile menu, form dialog, programme tabs,
  countdown and scroll reveals. Everything respects `prefers-reduced-motion`.
- The fonts are self-hosted woff2 files (Latin subset) from [Fontsource](https://fontsource.org).
- Vercel deploys `main` from GitHub. `vercel.json` adds security headers (CSP, nosniff, referrer,
  frame and permissions policies).
- The site is frontend only: no backend, database, analytics, cookies or third-party scripts. The
  mock forms check what you type and show a success message, but never send or store anything.

## Run it locally

```bash
npm install             # needs Node 22.23 or later
npm run dev             # dev server on http://localhost:4321
npm run build           # static site in dist/
npm run preview         # serve the built site
npm run check:content   # run after a build: every content.json value must be visible text
```

`node scripts/compare-content.mjs <original.json>` confirms that `src/data/content.json` still
matches the original brief file.

## How AI was used

We built the site with **Claude Code** (VS Code extension) and the **frontend-design** plugin, one
prompt per step. `PROMPTS.md` holds the plan, and `AI-LOG.md` records every step.

- **Claude** proposed three design concepts. It then wrote the code for each section and the mock
  forms, rewrote the content checker, drew the social card image, and ran the responsive,
  Lighthouse, design-review and final checks in headless browsers.
- **The team** prepared the rules and the prompt plan (`CLAUDE.md`, `PROMPTS.md`). We chose
  concept B and changed it: the navy festival night section, an always-open timeline,
  initials-stamp avatars, and the tilt and colour rules. We sent each prompt, checked the site on
  desktop and mobile, and spotted design problems by eye, such as the "History" / "Our story"
  label mismatch, small Vision & mission sub-headings and a lone "South West" chapter tag. We also
  merged each pull request and set up the Vercel deployment.

## Credits

- **Content:** the WEB '26 hackathon brief (`src/data/content.json`), fictional.
- **Fonts:** Young Serif (© The Young Serif Project Authors) and Libre Franklin (© The Libre Franklin
  Project Authors), both under the SIL Open Font License 1.1, via Fontsource.
- **Artwork:** the logo, stamps, illustrations, icons and map are original SVG made for this project,
  and the social card PNG is rendered from one. There are no photos, stock icon sets, real logos,
  crests or government symbols.
- **Built** by our team for WEB '26, with Claude Code.
