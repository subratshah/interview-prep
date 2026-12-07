# Interview Prep — Agent Guidance

## Project Overview

A vanilla JavaScript single-page application for interview preparation: curated questions
across Android, Behaviour, Data Structures and System Design, with Learn/Quiz
modes, a section-derived roadmap pane, progress tracking (local SQLite API with a localStorage
fallback), and a command palette that searches every question and every rendered answer card.

## Quick Start

```bash
# Serve locally (the app itself has no build step)
./start-server.sh           # PORT env var overrides the default 1000
# or: node server/proxy-server.js
# Windows: launch.bat       (sets PORT=1000 and opens the page)
```

Then open `http://localhost:1000`. `start-server.sh` execs `server/proxy-server.js`, which serves
the repo root statically on **1000** and spawns `server/server.js` — the progress API on **1001**,
built on `node:sqlite`, so it needs **Node ≥ 22**. The proxy binds every interface (`HOST`,
default `0.0.0.0`) while the API it spawns binds `127.0.0.1` only — LAN clients reach the API
through the proxy's same-origin `/api` forward. That is why the script also
prints a `http://<lan-ip>:1000` URL for other devices (allow the `node` binary through the OS
firewall, not Python). Any plain static server works too (`python -m http.server 1000`,
`npx serve`): with no API answering, the app keeps progress in localStorage instead.

## File Structure

```
├── index.html              # Entry point (generated: template + components)
├── index.template.html     # Template: `<!-- @include … -->` markers + <script> tags
├── start-server.sh         # Static + API server starter (default port 1000)
├── launch.bat              # Same starter for Windows
├── AGENTS.md               # This file
├── .gitignore              # `.*/ ` (covers the private `.notes/` prep folder) + `.agents/` + `.notes/`
├── .agents/                # Local agent scratch; gitignored and never loaded by the app
├── .vscode/                # launch.json + tasks.json (tracked despite the ignore rule)
├── components/             # HTML partials composed into index.html
│   ├── README.md
│   ├── bottom-nav.html
│   ├── command-palette.html
│   ├── detail-panel.html
│   ├── diagram-modal.html
│   ├── feed.html
│   ├── sidebar.html
│   └── topbar.html
├── data/                   # Question databases (one <script> per topic)
│   ├── android.js          #   tech-* (ids have gaps where questions were merged)
│   ├── behavioral.js       #   behav-*
│   ├── data-structures.js  #   ds-*
│   ├── system-design.js    #   sd-*
│   ├── notes.js            #   NotesDB registry: concept notes → .md files
│   └── roadmaps.js         #   RoadmapDB: band ORDER per topic; membership derived
│   ├── notes/<topic>/<NN>-<id>.md   #   Concept notes (Markdown, fetched at runtime)
├── scripts/
│   ├── compose-html.mjs    # Composes index.html from components (--check = staleness gate)
│   └── validate-data.mjs   # Schema gate for data/*.js + notes registry (exit 1 on error)
├── server/
│   ├── proxy-server.js     # Static on 1000; spawns and forwards /api to 1001
│   ├── server.js           # Zero-dependency node:sqlite progress API on 1001
│   └── package.json        # interview-prep-server, engines.node >= 22
├── skills/mock-interview/  # Agent skill: SKILL.md + reference/progress-api.md, roadmap.md
├── skills/make-notes/     # Agent skill: source → concept notes; reference/format.md
├── skills/analyze-interview/ # Agent skill: transcript → cleaned transcript, graded report, playbook in gitignored .interview/; reference/{report-format,playbook}.md
├── skills/solve-step-by-step/ # Agent skill: router for DSA / system design / Android concepts → verified, stepwise solution ending in Kotlin; reference/{dsa,system-design,android-concepts,worked-example}.md
├── skills/quick-answer/   # Agent skill: SD prompt or Android concept → one scannable Markdown card, reasoning inline (no file reads, no Kotlin)
└── view/
    ├── app.js              # Main application logic (detail layout: see Architecture Notes)
    ├── style.css           # All styles (rem lengths; see Code Style)
    └── theme-init.js       # Pre-paint theme + zoom ladder, loaded by index.template.html
```

There is no `.claude/`, `.cursor/` or `.codex/` in this checkout and no `view/cmd-launch-init.js` —
palette keys are handled inside `view/app.js`. Ignore the `.claude/handoff.md` reference in an
`app.js` comment; nothing at that path is tracked or present.

## Key Conventions

- **No build step** — pure vanilla JS, CSS, HTML served statically; `scripts/compose-html.mjs` is
  the only generator, and it only regenerates `index.html`
- **Question data** lives in `/data/*.js`, each calling `QuestionDB.register('topic', [...])`
- **New questions** go in the appropriate `/data/*.js` file following the schema below
- **New data files** need a `<script>` tag in `index.template.html` *after* `view/app.js` (which
  defines the registry) and *before* `data/roadmaps.js` (which reads the registry), then a compose
- **Concept notes** are Markdown in `data/notes/<topic>/<NN>-<id>.md`, registered in `data/notes.js`
  via `NotesDB.register([...])`; its `<script>` sits after the question data and before
  `data/roadmaps.js`
- **UI components** are HTML partials in `/components/` composed into `index.html` by `scripts/compose-html.mjs`
- **Main logic** in `/view/app.js` — modular IIFE pattern with `QuestionDB` / `RoadmapDB` namespaces

## Question Data Schema

Common fields on every question object in `data/*.js`:

```javascript
{
  id: "tech-1",           // unique identifier (tech-N / ds-N / behav-N / sd-N)
  type: "android",        // register() overwrites whatever you write with the topic key
  num: 1,                 // display number — equals the id suffix (every existing row obeys this)
  difficulty: "E",        // "E" | "M" | "H" — also the roadmap cell hue
  star: true,             // boolean — important/featured (2px cell border)
  section: "Kotlin",      // section name: feed scoping, sidebar rows AND roadmap matrix rows
  title: "What is...",    // question text
  tags: ["kotlin", "basics"], // array of strings
  related: ["tech-2", "tech-5"], // array of related question IDs
}
```

Topic-specific content fields (all markdown; the renderer omits a card whose key the question does
not fill):

**Technical** (`android.js`, `data-structures.js` → `TECH_SECTIONS`):

```javascript
{
  keyPoints: "- ...",        // the full detail — 🔑 Key Points card
  answer: "- ...",           // short summary of it — 💡 "Expected Answer" card
  complexity: "- Access: O(1)...", // big-O notes: every data-structures question, never android
  followUp: "**Follow-up:** ...\n> ...", // optional — 🧵
  redFlags: "- ...",         // 🚩 required
}
```

Every technical question carries **both** `answer` and `keyPoints`: `keyPoints` holds the detail
(on average ~1.8× the length of `answer`, code blocks included), `answer` holds a summary of at
most 3 bullet lines — no question exceeds 3 today. Note the label inversion: the card headed
💡 **Expected Answer** shows the short `answer`, and 🔑 **Key Points** shows the long body. That is
also why `DETAIL_LAYOUT` packs `answer` and `keyPoints` into one band on android (no `complexity`
to pair `keyPoints` with) while data-structures gives `answer` its own full-width row.

Do not reintroduce `expectedAnswer` as a body field: no technical or
behavioural question uses it. What is left of it is plumbing only — the
`fallback: 'expectedAnswer'` on the `answer` entry of `TECH_SECTIONS` and the
`q.answer || q.expectedAnswer` in `collectDetailValues`. Keep those guards, and write new
questions as `answer` + `keyPoints`.

**Behavioral** (`behavioral.js` → `BEHAVIORAL_SECTIONS`):

```javascript
{
  listenFor: "- ...",        // 👂 interviewer signal list (required)
  starGuide: "- ...",        // ⭐ STAR framing hint (required)
  redFlags: "- ...",         // 🚩 (required)
}
```

**System Design** (`system-design.js` → `SD_SECTIONS`, Hello Interview delivery order — every
question is a *design*; concept questions live in notes, not here):

```javascript
{
  scope: "**Clarifying questions:**\n...\n**Assumptions:**\n...\n**Below the line (out of scope):**\n...", // → ❓ + ❗ cards
  functional: "- ...",       // functional requirements
  nfr: "- ...",              // non-functional requirements
  capacity: "- ...",         // optional — only when the numbers change the design
  entities: "- **Name**: key fields; relationship", // 3–7 bullets (+ optional **Storage** table)
  api: "```\nPOST /plural ...\n```", // endpoints; mobile = client↔server contract + on-device interface
  architecture: "### 1) <FR>\n1. ...\n### Final design\n```mermaid ...", // steps left, diagram right
  deepDives: "### 1) How do we ...?\n#### Bad: ...\n- **Approach:** ...\n- **Challenges:** ...\n#### Great: ...\n**Verdict:** ...",
  pitfalls: "- ...",
}
```

Every field except `capacity` is required (`validate-data.mjs`), and the retired keys `approach`,
`tradeoffs`, `followUp` and `dataModel` are errors: trade-offs and follow-ups belong inside deep
dives, a storage table under Core Entities. `deepDives` holds 2–4 dives, each a `### ` question with
≥ 2 `#### Bad|Good|Great: <name>` tiers in that order (each with **Approach** and **Challenges**,
1–2 short bullets — they render side by side) and a closing `**Verdict:**` line; the renderer splits
it into one card per dive. The pane is staged by `{ stage, minutes }` divider rows: ① Requirements ·
② Setup (Entities | API) · ③ High-Level Design · ④ Deep Dives. `scope` is one blob that becomes two cards sharing the first row — **Clarifying
Questions** (❓) and **Assumptions** (❗) — split by `SCOPE_ASSUMPTIONS_HEADING` on a bold
`**Declared assumptions:**`-style marker anywhere in it (the wording, case and trailing colon vary,
and it may sit inline with its first bullet); every blob carries a marker today, so the standalone
🎯 `scope` card is a live code path with no data behind it. ❓ belongs to Clarifying Questions; the
🧵 Follow-ups card exists only for technical topics now.

## Code Style

- No linter/formatter configured currently
- 2-space indentation, single quotes, trailing commas where valid
- If adding Prettier/ESLint, configure in this repo root
- **`view/style.css` lengths are `rem`, not `px`** — `html { font-size: calc(18px * var(--z)) }`
  is the single dial that scales the whole UI. The sheet was written against a 16px
  reference, so a value of `Npx` becomes `N/16` rem (e.g. 24px → `1.5rem`). New rules must
  follow that: anything larger than 2px is rem. The exceptions are deliberate: 1–2px
  hairlines (borders, sun-ray dots, scrollbars) stay `px`, and `@media` thresholds stay
  `px` so they keep meaning "window CSS pixels" and react to browser zoom.
- Percentages of the window use `vw`/`vh` (the search pill, the palette, the collapse
  thresholds); never a `100vh`-tall shell — panels fill `height: 100%` and scroll per column.
- **Never make a percentage a `clamp()` minimum, or a grid/flex item's own track size** — the
  percentage resolves against the box the declaration is sizing, so the cycle collapses. Fixed rem
  tracks are the fix (`.rm-cells` is a nowrap flex run of `--rm-cell` squares with `flex: none` on
  each cell — without that one declaration a 34-cell row silently shrinks every cell to ~14px while
  the token still *says* 22px on the line above), and the search pill's `clamp()` floors at `11rem`.
  The sibling mistake is a rem value converted from the wrong base:
  `.empty-desc` at `2rem` wrapped one word per line until it became `20rem`.

## Testing

No test infrastructure exists currently. All verification is manual via browser, plus three cheap
gates that need no server: `node --check view/app.js` / `node --check data/<topic>.js` for syntax,
`node scripts/compose-html.mjs --check`, which exits 1 when `index.html` no longer matches the
template plus components, and `node scripts/validate-data.mjs`, which loads every `data/*.js` and
the notes registry and exits 1 on a schema break (id/num mismatch, missing required field, an
`answer` over 3 bullets, `complexity` on android, an unknown `related` id, an unregistered or
missing note file). It warns, without failing, when `keyPoints` is shorter than `answer`.

## Adding New Questions

1. Open the appropriate file in `/data/` (e.g., `android.js`)
2. Add a new object to the array passed to `QuestionDB.register()`
3. Follow the schema above — unique `id` (next unused suffix for the topic) and `num` equal to that suffix
4. Check the `section` value: it *is* the roadmap matrix row. A section missing from `SECTION_ORDER`
   in `data/roadmaps.js` still reaches the path — `build()` appends it in data order — so the only
   cost is its position, which the sidebar shares (`groupBySection` sorts by the same bands). Add the name there to place the row deliberately, and never hand-list
   question ids anywhere: the derived id map this replaced covered only a fraction of the Android ids and put
   `sd-14` in two rows
5. Run `node scripts/compose-html.mjs` if you also modified components
6. Refresh browser to verify

## Adding Notes

Follow `skills/make-notes/SKILL.md` (format in `skills/make-notes/reference/format.md`). One note
per concept — a new source extends existing notes; propose the note list before writing. Register
each file in `data/notes.js`; question ids appear only in `related` (registry or a section's
`<!-- related: … -->`) and must exist in `QuestionDB`. Learning content only — no recruiter/HR text,
personal stories, private links or logistics. Verify with `node --check data/notes.js` and
`http://localhost:1000/#tab=<topic>&note=<id>`.

## Modifying UI Components

1. Edit the relevant `.html` file in `/components/`
2. Run `node scripts/compose-html.mjs` to rebuild `index.html`
3. Run `node scripts/compose-html.mjs --check` to prove it, then refresh browser

## Architecture Notes

- **SPA with hash routing** — two accepted forms: `#<questionId>` (e.g. `#sd-63`) and the
  canonical `#tab=<topic>&q=<questionId>` written by `pushURLState`. `restoreStateFromURL` parses
  both (the short form only when the id matches a real question); `initializeHashRouting` adds a
  `hashchange` listener so a link pasted into an already-open tab re-renders. A bare `#<topic>` is
  not a form. The outgoing write uses `history.replaceState`, which never fires `hashchange`, so
  URL writes cannot re-trigger routing. Two note forms: `#tab=<topic>&note=<id>` opens the topic's
  notes section with that note in the pane, and `#tab=<topic>&notes` (bare flag) opens the notes
  section with nothing selected (`#detail-empty`). A legacy `&s=<idx>` is ignored.
- **Concept notes** — `window.NotesDB` (register/all/byTopic/get) is defined in `view/app.js` beside
  `QuestionDB`; `data/notes.js` fills it. Note bodies are **fetched** at runtime from the registry
  `file`, so they need a served origin — `file://` cannot load them. Navigation mirrors a question
  section: when the topic has notes, the sidebar ends with **one** `.sb-item` row "📚 Notes"
  (count = notes in the topic, no progress bar; absent otherwise). It sets `state.notesSelected`,
  and the feed then shows one `.qcard-note` per note in registry order; ↑/↓ move across those cards.
  Feed cards share one anatomy — title → pill row → footer starting with the position chip. A
  question card is title · tag pills · `Q<n>` chip (position in the feed list; palette cards carry no
  chip). A note card is icon + title · the note's H2 section titles as `.qcard-tag` pills (as many as fit in two lines,
  then `+N`; "Loading…" until fetched) · `Ch. <n>` chip (position in the topic's registry order, the
  `NN-` file prefix). The old summary snippet and "N sections" chip are gone; notes have no difficulty
  and no left stripe. A note is **important** (⭐ on its card corner and in its header) only when its
  registry entry in `data/notes.js` sets `star: true` — a hand-picked set of the
  most-asked topics (no fixed share). Do not derive it from starred related questions: that marked 29 of 37
  system-design notes. The ⭐ Important filter (`statusFilter === 'star'`) filters the notes feed too, and
  the sidebar "📚 Notes" count drops to match. Opening one sets `state.activeNoteId` and renders the **whole note** in
  `#detail-note` — a third sibling `.detail-inner` of `#detail-question` and `#detail-roadmap`
  (its own scroller is `#note-body`): the summary as a headerless lead card, then one full-width
  `.notion-block` per H2 (`data-note-section`), with its H3s rendered inline — its header is a
  toggle button shared with question cards (`wireCardToggle`), every render starts expanded and no
  collapse state is stored, so a palette or back-link jump always lands on an open card —
  and a "Related questions" block = registry `related` ∪ every section's `<!-- related: -->` ids,
  deduped in order. Question and note detail views share one header order: `‹ ›` · position chip ·
  identity · meta. A question header is ‹ › · `Q2 / 31` (`#qv-pos`, position in the sorted feed,
  hidden when the question is not in the current feed) · `#63` (`#qv-num`) · ⭐ · difficulty ·
  section · tags. A note header is ‹ › · `Ch. 8 / 37` (`#note-pos`) · `📚 Note` (`#note-badge`) ·
  ⭐ (`#note-star`, when important). `‹ ›` means previous/next item in the current list in both
  views: on questions `#q-prev`/`#q-next` (`stepQuestion`) walk `getSortedFeedQuestions()` order,
  with no wrap, disabled at the ends and when the open question is not in the current feed; on notes
  `#note-prev`/`#note-next` (`stepNote`). History back/forward is keyboard-only (← / →); there are no
  history buttons. Notes ignore Learn/Quiz. Selecting a question section, opening a question
  (feed, palette, back-link, history) or switching topic clears the notes state; opening notes
  ends roadmap mode. Questions named in a note's effective related ids show a "📚 Notes"
  back-link block (one row per note; it scrolls to the first section naming the id), and the
  palette lists note sections under a "Notes" group — a section hit opens the note scrolled to
  that card, a note-title-only hit opens it at the top.
- **Progress has two stores** — `saveRatings` / `saveSeen` write localStorage and then mirror deltas
  to `PATCH /api/progress` on `SERVER_API_BASE` fire-and-forget (`.catch(() => {})`); `PUT /api/progress`
  still replaces the whole set, while
  load prefers the API and only reads localStorage when that fails
  (`loadProgressWithServerFallback`, called from `initializeApp`, with a one-time
  `POST /api/import` of whatever localStorage held). Other keys stay localStorage-only:
  `interview-theme`, `interview-ui-zoom` (`interview-ui-zoom-v2` marks that the old forced
  `zoom: 1.5` was retired once), `interview-roadmap-mode`, `interview-focus-mode` (sidebar + feed hidden), `interview-hidden`, plus the unprefixed
  `sidebar-width` drag. **Learn/Quiz mode is not persisted at all** — `state.learningMode` starts
  `true` on every load, so a "restore the mode" key would be new behaviour, not a bug fix. The
  endpoint contract is in `skills/mock-interview/reference/progress-api.md`. The client talks to the
  API **same-origin** — `SERVER_API_BASE = window.location.origin` and `proxy-server.js` forwards
  `/api/*` to 1001, so any port or LAN IP works with no preflight. `server/server.js` additionally
  echoes `Access-Control-Allow-Origin` for `localhost`/`127.0.0.1` requesters and answers `OPTIONS`,
  which is what lets a *direct* call to 1001 (bypassing the proxy) work too. If progress "does not
  save", check the proxy is up before blaming the storage code.
- **Two independent size mechanisms** — browser zoom (⌘/Ctrl +−0) re-flows the layout and is
  never intercepted by the app; the in-app ladder (bare `+`/`-`/`0`, 70–250%) only moves
  `--z`. Do not add a CSS `zoom`/`transform: scale` on a root element: it multiplies `100vh`
  past the window and hides the real viewport from `@media`.
- **Topbar** — three zones (`topbar-left/center/right`), the search pill is pinned to the
  window centre, and `@container topbar` stages (68/63/58/42/30/26rem) drop decorative words
  in the tight band instead of letting the groups collide. Topic tab labels never shorten;
  the strip pans. The right-hand zone holds four controls: the roadmap switch, Learn/Quiz,
  theme and RESET — all three toggles are `role="switch"` with `aria-checked`, never a class-only state.
- **Markdown rendering** — marked.js for answers, Mermaid for diagrams (mermaid is configured
  in `runMermaidInContainer` with the live root font size so diagrams track the ladder)
- **Detail pane layout is declared, not inferred** — `DETAIL_LAYOUT` in `view/app.js` lists the
  ordered rows per topic in five forms: `{ cols: [a, b] }` (two cards share a row), `{ half: k }`
  (one card; the row's other column stays empty), `{ full: k }` (a spanning card),
  `{ pack: k }` (one card that joins packing) and `{ stage, minutes }` (a full-width, non-sticky
  divider, emitted only when a card follows it before the next stage; system design only). `buildDetailRows` flattens that into cards carrying
  `db-half` / `db-full` / `db-band`, with `db-row-start` on the first card of every row: two or more
  *consecutive* one-card rows (a `cols` row whose partner is absent, or a `pack` row) collapse into
  one `.db-band` — a single grid item whose inner grid is filled column-first, so lone cards stack
  beside each other instead of each owning a hole-ridden row. A lone `{ half }` is a chosen empty
  column and breaks a run; a run of one stays a plain half row. `.detail-inner` is the named
  inline-size container `detail`; two columns engage at `min-width: 35rem` of *that* container,
  otherwise one column. Put span decisions in `DETAIL_LAYOUT` — the previous content-type inference
  (`:has(table)` / `:has(pre)` / `:has(.mermaid)`) was removed because it mispredicted: the renderer
  replaces the mermaid `<pre>` with `.mermaid-container`, and code blocks and tables are not
  reliably detectable from markup. Keep `.detail-body` on `grid-auto-flow: row`: `dense` re-pairs
  declared rows (measured: `keyPoints` landing beside `followUp`). A data key the layout omits still
  renders, as its own full-width row — dropping content was the original clipping bug.
- **Never give a detail card a height** — `.notion-block { overflow: hidden }` (needed for its
  rounded corners) zeroes a grid item's automatic minimum size, so if the answer column ever gets a
  definite height again every implicit row collapses to its header bar and the content becomes
  unreachable with **no scrollbar**. `grid-auto-rows: max-content` on `.detail-body` (and on
  `.db-band`) is what prevents it. Same trap one level down: `overflow-x: auto` on
  `.notion-block-body` is safe only while that box has no `height`, `max-height` or `overflow-y`.
- **Sections follow Learn/Quiz** — all answer sections render expanded in Learn mode and collapsed
  in Quiz mode, re-derived on every render (`isCollapsed = !state.learningMode`) with no stored
  card state; `purgeCollapsedCardStorage` deletes the old `notion-collapsed::*` LocalStorage keys
  once at startup. The `defaultOpen` flags in `TECH_SECTIONS` / `BEHAVIORAL_SECTIONS` /
  `SD_SECTIONS` are dead metadata — read them as documentation of intent, never as behaviour.
- **Empty detail pane** — with no question selected `renderMainPanel` shows `#detail-empty`
  (`components/detail-panel.html`): a centred column of 📋, the "Select a question" title, a
  `.empty-desc` hint and the `↑/↓ · Space · 1/2/3` chip row. It is a sibling of both
  `.detail-inner` views, and roadmap mode hides it along with `#detail-question`. Its `.empty-desc`
  still names ⌘E — the palette's legacy alias — while the topbar chip reads ⌘⇧F; treat the markup,
  not the sentence, as the authority (see the palette bullet).
- **Diagram modal** — click, Enter or Space on a `.mermaid-container` clones its rendered SVG into
  the body-level `#diagram-modal` (`components/diagram-modal.html`), 92vw wide with height capped
  at 84vh; Esc, the ✕ button or the backdrop close it and focus returns to the diagram. It has to
  live at body level because `.detail-inner`'s inline-size containment makes that box a containing
  block for `position: fixed` descendants — an overlay rendered inside the answer pane is trapped
  there. The roadmap tooltip is body-level for the same reason — `roadmapTip()` appends
  `#roadmap-tooltip` to `document.body` rather than to the pane.
- **Command palette** — ⌘⇧F / Ctrl+Shift+F opens it (`paletteShortcutMatches` in `view/app.js`);
  ⌘E / Ctrl+E still works as a legacy alias, and both are ignored while focus sits in a text field
  other than the palette input. The topbar chip is rewritten per platform by `syncCmdKbdHint`
  (`#cmd-kbd-hint`), so do not hardcode a second one. `cmdFuzzyScore` is a **per-word in-order
  substring matcher**, not a fuzzy one: every whitespace-separated token must appear as a
  contiguous, case-insensitive substring of the text, each starting no earlier than the end of the
  previous. Do not reintroduce scattered-character/subsequence matching — it was removed on purpose,
  because "sreq" then matched "search request" and ranking could not tell the difference. Ranking
  weights title › section = tags › type/id/num (`cmdScoreDirect`), a whole-word inverted index
  (`cmdPostings` over `cmdCleanBodyText`) adds hits from every rendered answer card with a ~100-char
  snippet, and `#tag` / `@section` tokens filter the set with Tab completion. On phones (`≤600px`)
  the palette opens as a bottom sheet identical in behavior to the Menu sheet: it slides up with
  `sheet-open` / slides down with `sheet-closing` (cubic-bezier easing), the scrim fades in/out
  with `scrim-in` / `scrim-out`, a drag handle sits at the top of the panel, result cards fill the
  sheet width, and closing waits for the `sheet-down` animation to end before hiding the overlay.
- **Roadmap pane** — the topbar `#roadmap-btn` is a `role="switch"` (`toggleRoadmap` →
  `setRoadmapMode`, persisted in `interview-roadmap-mode`). The view is `#detail-roadmap`, a
  **sibling `.detail-inner`** of `#detail-question` inside the detail pane, so it inherits the
  pane's single scroller, its `.hidden` switching and the named `detail` container; `.roadmap-head`
  is `position: sticky` in that scroller — pinned on **both** axes, since the pane also scrolls
  horizontally — and a second scroll box under it is the bug to avoid. It is a **matrix**: one row
  per question `section` (`data/roadmaps.js` → `RoadmapDB`, one row per section in four labelled topic blocks,
  every question exactly once, no id in two rows) and one cell per question, ragged — columns never align
  across rows, so nothing may impose a fixed column count. A cell is a real `<a href="#id">`, so
  ⌘-click opens through the app's own hash routing. **Encoding: hue = difficulty only**
  (`.rm-diff-E/M/H` → `--diff-*`; the E-circle / M-rounded / H-sharp dialect is deleted, the words
  live in the legend and the aria-label), **memory = alpha over an opaque matte** (`.rm-mem-0..3`
  on the `::before` fill layer, never on the cell, so hover/focus cannot fake confidence; unseen
  is a hollow 1px hue edge), **importance = a bold 2px border** (`.rm-star`) — whose cost is that
  at `rm-mem-3` the edge and the field are the same full-strength hue, so a starred *and* "knew"
  cell is pixel-identical to an unstarred one. Geometry is four shared tokens only: `--rm-cell`
  22px, `--rm-gap` / `--rm-row-gap` 3px, `--rm-label` 150px — no rule or inline style may size a
  cell another way. `roadmapSections()` is the single grouping source, `roadmapColumnOrder()` sorts
  starred-first then E→M→H (stable), rows stay in data order, and the open question carries
  `.rm-cur` (1px neutral ink outline outside the matte, gated by `ROADMAP_MARK_CURRENT`); there is
  deliberately **no** "you are here" and **no** "next gap" mark. *Known* still means
  `rating === 'know'` — not "any rating". **`interview-hidden` is not a display filter**: hidden
  questions appear in the matrix, the feed and every count exactly like the rest, still carrying
  `data-ghost="1"`, and clicking one still unhides it (the pane's only un-hide path, so the Hide
  control has no visible effect today). Keyboard: one tabbable cell per pane (roving `tabIndex`),
  arrows/Home/End move across `data-rmr`/`data-rmc` and `stopPropagation()` so the feed selection
  does not follow, Enter activates, Space is swallowed, and Esc leaves the pane before it closes the
  palette. Opening any question ends roadmap mode; a tab switch keeps it and restarts at the top; a
  sidebar section click keeps it, scrolls to that row and fades the **row label** (`.rm-row-flash`,
  colour only — a flash that touched cell fill would fake a memory level for its duration).
- **Phone tier** — at `max-width: 600px` (`PHONE` matchMedia in `view/app.js`) the bottom bar
  (`components/bottom-nav.html`) replaces the focus rail and the topbar: ▤ Questions · 🔍 Search ·
  ☰ Menu. Each button opens an Android-style modal bottom sheet — rounded top corners, a drag
  handle, a scrim — closing on the scrim, Esc, its bar button (Search also on ‹). There is
  deliberately **no swipe-down dismiss** (a bottom flick must not close a sheet). The detail pane
  starts at the top of the screen; the topbar shows only as the Questions sheet's header. Touch
  targets are ~29px (`pointer: coarse`, a deliberate 20% below the earlier 36px) and the bottom bar is
  40px tall (`--bn-h`; icon and label are sized to fit it exactly). Search and Menu sheets wrap
  their content, capped below the status bar; scrollbars are hidden inside sheets. Roadmap geometry
  shrinks to `--rm-label 5.3333rem` / `--rm-cell 1.1111rem`. `--kb` tracks the on-screen keyboard
  (only while a text field has focus) so the search sheet's input stays above it. Swipe gestures:
  horizontal on the detail pane steps prev/next, a left-edge swipe opens the Questions sheet. The bar
  is `display: none` above 600px. Wired by `initBottomNav` in `view/app.js` (menu rows proxy clicks
  to `#roadmap-btn` / `#mode-toggle` / `#theme-toggle` / `#reset-memory-btn` via `data-proxy`).
  Search and Menu sheets use `sheet-open` / `sheet-closing` and `scrim-in` / `scrim-out`; those
  classes animate only at ≤600px without reduced motion, and `afterSheetAnimation` hides a sheet when
  its `sheet-down` ends — or at once when no animation runs, which is what keeps the desktop palette
  instant. The phone Search rules are id-scoped (`#cmd-overlay`, `#cmd-panel`) because the global
  palette rules come later in `style.css`; results render in `.cmd-group` wrappers so the phone list
  can run bottom to top with each label on its own group.
- **No framework** — vanilla `<script>` tags (no ES modules), IIFE namespace pattern (`QuestionDB`,
  `RoadmapDB`, app state). Load order in `index.template.html` is load-bearing: `view/app.js`
  defines `window.QuestionDB` before any `/data/*.js` registers into it, and `data/roadmaps.js`
  comes last because it derives bands from the finished registry.
- **Accessibility** — keyboard navigation (↑/↓, Space reveal, 1/2/3 rate, ←/→ history, F focus mode — hides sidebar + feed; the ⇤ button in the feed header and the ⇥ rail toggle it too; the detail header's ‹ › buttons step to the previous/next item in the current list),
  ARIA labels, a real focus trap while the palette is open (`aria-modal="true"`), and roadmap cells
  carrying full state in their `aria-label`.

## Deployment

Static site — deploy to any static hosting:

- GitHub Pages (push to `gh-pages` branch or use Actions)
- Netlify / Vercel / Cloudflare Pages (connect repo)
- Any web server serving the directory

Progress then lives in localStorage only: `server/` (Node ≥ 22, `node:sqlite`) is not part of a
static deployment.

## Troubleshooting

- **Questions not appearing** — check browser console for JS errors in `data/*.js` syntax
  (`node --check data/<topic>.js`)
- **A question seems missing from the feed** — usually section-scoping, not bad data: the feed shows
  exactly one section at a time (`getFeedQuestions`), and the sidebar lists the sections for the
  active topic in `SECTION_ORDER` order (unlisted sections last, in data order) — for system design that is Mobile, Classic,
  Architecture, Frontend and Staff / Platform (counts drop under active facets). Pick the section in
  the sidebar, or let ⌘⇧F find it: the palette searches every question across topics by title,
  section, tags, type/id/num and the text of every answer card
- **A question is missing from the roadmap** — its `section` is not what you think it is. Hiding is
  no longer a cause: `interview-hidden` does not remove a question from the matrix, the feed or any
  count (see the roadmap bullet); a hidden question still carries `data-ghost="1"` and clicking it
  restores the flag
- **Styles broken** — verify `view/style.css` loads (check Network tab)
- **Command palette not opening** — the handler lives in `initializeKeyboardHandlers` in
  `view/app.js` (⌘⇧F primary, ⌘E alias) and the `#cmd-launch` button is wired in
  `index.template.html`; make sure neither is shadowed and that focus is not in another text field
- **Notes not loading** — serve the app (`./start-server.sh`, `launch.bat` or any static server);
  `file://` blocks the `.md` fetch. Then check the registry `file` path in `data/notes.js` matches
  `data/notes/<topic>/<NN>-<id>.md` (Network tab shows the 404)
- **Progress not saving** — verify LocalStorage isn't blocked (private browsing, storage full), then
  check `SERVER_API_BASE` and whether `server/server.js` is actually up (see the two-stores bullet)

## Agent-Specific Guidance

- **Keep it vanilla** — do not add a bundler, TypeScript, or framework without explicit approval
- **Data first** — new questions go in `/data/*.js`, not hardcoded in HTML/JS
- **Derive, don't duplicate** — a question's `section` is its feed group and its roadmap band; never
  keep a second list of ids that can drift from `/data`
- **Follow patterns** — mimic existing code style in `app.js` for new features
- **Compose before commit** — if you edit `/components/` or `index.template.html`, run
  `node scripts/compose-html.mjs` and confirm with `--check`
- **No tests to run** — manual browser verification only
