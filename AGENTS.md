# Interview Prep — Agent Guidance

Vanilla JS interview-prep app. Run `node server/proxy-server.js` → http://localhost:1000 (Node ≥ 22).
Read the code for structure and behaviour. This file holds only rules.

## Rules

- Keep it vanilla: no bundler, TypeScript or framework without approval.
- Follow the surrounding style: 2-space indent, single quotes, trailing commas.
- Content goes in `data/`, never hardcoded in HTML or JS.
- Derive, don't duplicate: a question's `section` is its feed group and roadmap row. Never hand-list question ids.
- `index.html` is generated: edit `components/` or `index.template.html`, then run `node scripts/compose-html.mjs`.
- Script order in `index.template.html` matters: `view/app.js`, then `data/*.js`, with `data/roadmaps.js` last.
- `.interview/` and `.notes/` are private: never commit or publish their content.

## Content

- New question: next unused id for the topic, `num` equal to the suffix. `scripts/validate-data.mjs` is the schema.
- Technical questions: `keyPoints` is the full detail, `answer` a summary of at most 3 bullets. No `expectedAnswer`.
- System design: every question is a design; concept questions become notes.
- Notes: follow `skills/make-notes/SKILL.md`. Learning content only: no recruiter or HR text, personal stories, private links or logistics.

## Styling

- `view/style.css` lengths are `rem` (px / 16). Only 1–2px hairlines and `@media` thresholds stay `px`.
- Use `vw`/`vh` for shares of the window; panels are `height: 100%`, never a `100vh` shell.
- Never use a percentage as a `clamp()` minimum or as a grid/flex item's own track size.
- No CSS `zoom` or `transform: scale` on a root element.

## Decisions not to undo

- Palette search matches whole substrings per word, never fuzzy/subsequence.
- Phone sheets have no swipe-down dismiss.
- Never give a detail card a height. Card spans are declared in `DETAIL_LAYOUT`; `.detail-body` stays `grid-auto-flow: row`.
- The roadmap has no "you are here" or "next gap" mark.
- A note's star is set by hand in `data/notes.js`, not derived.
- The app saves progress with `PATCH` (changed ids only); `PUT` replaces everything.

## Verify

- `node scripts/validate-data.mjs`
- `node scripts/compose-html.mjs --check`
- `node --check` on edited JS
- No test suite: check UI changes in a browser.
