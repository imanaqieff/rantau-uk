# AI log — Rantau UK (WEB '26)

Tools: Claude Code (VS Code extension) with the frontend-design plugin.

| Date | Who | What Claude did | What we changed by hand |
|------|-----|-----------------|-------------------------|
| 2026-12-11 | Claude | Proposed 3 design concepts (Pasar Malam, Surat dari Rantau, Benang Wau) and a component map. | Team chose B "Surat dari Rantau" and changed it: navy festival "night" section with string lights, always-open stamp timeline, initials-stamp avatars, max 2° tilt, colour rules. |
| 2026-12-11 | Claude | Skeleton: Astro 7 static setup, design tokens, self-hosted fonts (Young Serif + Libre Franklin 400/600), original wau-in-postmark logo, sticky header with active-section nav + accessible mobile menu, airmail customs demo label, skip link, section shells reading from content.json. | — |
| 2026-12-11 | Claude | Hero (tilted airmail envelope, h1 address block, SVG "LONDON 1998" postmark with stamp-on animation, perforated wau + bunga raya stamp, CTA buttons) and About (ruled airmail letter overlapping the hero, italic pull-quote, franking-mark key facts with count-up, chapters as routing labels on a dashed route). Checked at 360/768/1280 with headless Chrome screenshots; fixed a count-up bug that showed negative numbers and a margin line crossing text on mobile. | — |
| 2026-12-11 | Claude | History timeline: 8 milestones as CSS-masked perforated stamps in an `<ol>`, each with an original 3-colour line illustration drawn from its image_prompt; 2023/2026 as larger yellow "special issue" stamps; CSS-only snaking airmail route on a 4×2 desktop grid (row 2 runs right-to-left), 2 columns on tablet, left rail on mobile; postmark cancels each stamp on scroll (IntersectionObserver, none with reduced motion). Checked at 360/768/1280. | — |
