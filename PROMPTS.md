# Prompts for Claude Code — paste them in order

Send one prompt, wait for it to finish, check the result in the browser, then send the next one.

---

## 1. Set up the project (Plan mode ON)

```
Read CLAUDE.md and src/data/content.json carefully. We are building the Rantau UK single-page site for the WEB '26 hackathon.

Before writing code, propose a plan:
1. Set up an Astro project in this folder (static output, TypeScript strict). Keep CLAUDE.md, AI-LOG.md and src/data/content.json. Move check-content.mjs to scripts/ and add "check:content": "node scripts/check-content.mjs" to package.json.
2. Use the frontend-design skill. Give me 3 distinct design concepts for this site rooted in Malaysian diaspora life in Britain (palette, two font pairings, motifs, hero idea, how the timeline/committee/festival sections will look). Avoid everything on the banned list in CLAUDE.md.
3. A component list mapping every JSON section to a component.
Do not build yet. Wait for me to choose a concept.
```

## 2. Build the skeleton

```
We choose concept [1/2/3] (with these changes: ...). Build the skeleton now: layout, design tokens (CSS custom properties), self-hosted fonts, the original Rantau UK SVG logo, sticky header with anchor nav and mobile menu, the "Demo content — fictional organisation" label, and an empty section for each part of the page. Render from content.json. Then run npm run build, fix any errors, and commit.
```

## 3. Build each section (one at a time)

```
Build the Hero and About sections fully from content.json (tagline, name meaning, full name in English and Malay, summary, description, all 5 key facts, all 7 chapters, both hero buttons). Make it look like our concept, not a template. Check it at 360px and 1280px. Build, then commit.
```
Then repeat with:
- `History: all 8 milestones as a timeline that suits our concept (not a plain vertical line of cards). Add tasteful scroll-reveal that respects reduced motion.`
- `Vision & Mission: vision, mission, 4 commitments with original SVG icons, 3 values (Muhibbah, Gotong-royong, Hormat) with their meanings.`
- `Committee: all 8 members with name, role, hometown, UK base, bio and quote, plus the term and intro. Use illustrated or SVG avatars, not photos of real people.`
- `Festival Rantau 2027: edition, tagline, dates, hours, venue (with an illustrated placeholder map, not a real map), description, last-year stats, 5 highlights, the 2-day programme as accessible tabs, the 4 ticket types, and the 3 CTAs with #tickets, #volunteer and #stalls anchors. Add a countdown to 2027-06-12T11:00:00+01:00.`
- `Testimonials, Get involved (4 options), Contact (emails, helpline, address, social handles as text linked to #) and Footer text exactly as in content.json.`

## 4. Mock forms

```
Make the Join, Volunteer and Apply-for-a-stall buttons open one accessible modal form (focus trap, Esc to close, labels, validation). On submit, show a success message only. No data is stored or sent anywhere. Add a note in the form saying it is a demo. Build, then commit.
```

## 5. Check the content

```
Run npm run build, then npm run check:content. Fix every missing string by rendering it from content.json (never by hiding text). Repeat until it reports 0 missing. Commit.
```

## 6. Make it work on phones

```
Check the whole page at 360, 390, 768, 1024, 1280 and 1920px wide. Fix overflow, cramped spacing, tap targets under 44px, unreadable text sizes and anything that breaks. Check the mobile menu and modal on touch. Commit.
```

## 7. Fix Lighthouse issues (paste your report)

```
Here are my Lighthouse results for the live site on mobile: [paste scores + the list of failed audits]. Fix each issue, prioritising performance and accessibility, without removing content or making the design generic. Explain what you changed. Build, check content, commit.
```

## 8. Review the design honestly

```
Review the site as a strict design judge. List the 10 things that look most generic, AI-made or unfinished, then fix the top 5. Keep everything that already works.
```

## 9. Final check before submitting

```
Final check against CLAUDE.md: all hard rules met, demo label visible, no real BPN name/logo, all social links are "#", no real map, check:content passes, build passes, no console errors, no horizontal scroll at 360px. Update AI-LOG.md and README.md (what the project is, tech stack, how AI was used, live URL). Commit.
```
