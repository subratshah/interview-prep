---
name: quick-answer
description: Answer a system design prompt or an Android/Kotlin concept question as one 30-second scannable card, reasoning inline. Use whenever the user asks to design a system, app, feed, service or mobile client ("design X", "how would you design X", "system design for X", "HLD of X"), even with no other wording, and during mock interviews and revision when the user says "quick", "quick answer", "cue card", "card first", or pastes an Android concept question for a fast answer. For a full verified solution ending in Kotlin ("solve", "walk me through", "give Kotlin"), use solve-step-by-step instead.
---

# quick-answer

## Purpose

Give the candidate something they can read in 30 seconds and say out loud, with the reasoning
folded into the same lines. One card, read top to bottom.

**Speed is the point: make no tool calls at all.** No file reads (not the question bank, not the
reference files), no web fetches, no code runs, no Kotlin. Answer straight from knowledge. An id
like `sd-1` is not looked up either. For a full verified solution that ends in Kotlin, use
`skills/solve-step-by-step` instead.

## 1. Classify

| The question is | Card |
|---|---|
| Design a system, app, feed, service or mobile client | SD card |
| How does X work, X vs Y, what happens when… (Android, Kotlin, coroutines, storage, security, architecture) | Android card |

If the prompt is ambiguous, state the assumption on the card; do not stop to ask.

## 2. Output: one card, nothing after it

Plain Markdown only: no code block, no HTML, no `<details>`, no separate Details section. One card
that holds **everything**: the recall keywords *and* the reasoning, condensed into the same lines.
Built to be read in a hurry:

- A **bold label** on its own line per block, then short bullets under it. A blank line between blocks.
- **≤ 8 words per bullet**, one idea each. Keywords and arrows (`→`), not sentences.
- The "why" rides on the line it explains, as an indented `↳` sub-bullet (≤ 8 words): a number,
  a failure, a follow-up. Add one only when it carries something the line does not.
- Dive tiers marked ❌ Bad / 🟡 Good / ✅ Great.
- **Entities, API and Design are the exception to the 8-word cap**: they carry fields, request/
  response shapes and numbered request paths in full, since that detail is what gets drawn and
  asked about.
- Only the **Say** line is a full sentence. Inline `code` only for real identifiers.

### SD card

```markdown
**⚡ <Prompt>**

**Scope**
- <product in one line>
- Out: <x, y, z>
  - ↳ <clarifying question that changed the design>

**Assumptions**
- ① … ② … ③ …   (users, read/write ratio, what's excluded)

**FR**
1. <user action>
2. <user action>
3. <user action>   (exactly 3)

**NFR**
- <metric threshold condition>   (3–5, no technology names)
  - ↳ <capacity number or consistency rule behind it>

**Entities**   (3–7, one bullet each; mobile: these are the local tables)
- **Name**: key fields · relationship
  - ↳ <non-obvious modelling choice>

**API**   (one bullet per endpoint; user always from the auth token)
- `METHOD /path {request}` → `200 {response}`
  - ↳ errors / idempotency / pagination: `401` refresh once · `429` Retry-After · `404` terminal
- Mobile: the key on-device interface too (repository methods, one line each)

**Design**   (one numbered sub-block per FR, then the diagram)
- **1) <FR>**
  1. <request path step: component → component, what it writes>
  2. …   (3–4 steps; say what survives offline / process death)
- **2) <FR>** …
- Diagram: one Mermaid `flowchart LR`, ≤ ~10 nodes, stores as `[(…)]`, edge labels only for
  mechanisms (`idemKey`, `SSE`, `cursor`)

**Deep dive 1 · "<NFR at risk, in its own words>"**   (2–3 dives, riskiest first)
- ❌ Bad: <mechanism> → <limit>
- 🟡 Good: <mechanism> → <limit>
- ✅ Great: <mechanism> → <cost>
- Flip: <simpler design> when <number/condition>
  - ↳ Q: <follow-up> → <answer>

**Pitfalls**
- <common mistake>   (4–6)

**Say:** "I'd harden A, B and C, starting with A because …"
```

### Android card

Same style, one card. Blocks: **Answer** (2–3 bullets), **Mechanism** (API/class → limit),
**Breaks when**, **Fix**, **vs**, **Follow-ups** (Q → A), **Pitfalls**, **Say**, with `↳` why-lines
where they add something.

## 3. Rules the card must pass

- Every option names a **mechanism and its limit**: "Redis latest-value + TTL; lost on restart", never "a separate DB" or "add caching".
- Every NFR has **metric + threshold + condition** ("pin ≤ 5 s old at dinner peak"). Technology names (Kafka, Redis, WebSocket) never appear in requirements.
- Each tier fixes the previous tier's limit. If it does not, rewrite the ladder.
- Every dive title quotes an NFR's own words; every flip names the simpler design **and** the number or condition where it stops being enough.
- Check-then-act races get an atomic mechanism (conditional `UPDATE … WHERE`, `UNIQUE` constraint, idempotency key). Across an external system (payment gateway) there is no shared transaction: use idempotency key + state machine + webhook/reconciliation.
- Mobile prompts: cover offline, flaky network, process death, battery, and old app versions somewhere on the card.
- Mark any API level, version or vendor-specific claim made from memory with `⚠ from memory`.

## 4. Using it in a mock

1. Get the prompt (from the interviewer, a peer, or `/mock-interview`). **Answer out loud first, timed**: 5 min for requirements, about 4 min per deep dive.
2. Then run `/quick-answer <prompt>` and compare your answer against the card line by line. Reread the `↳` lines for the ones you missed or got wrong.
3. Stuck on a follow-up mid-mock: `/quick-answer <follow-up>`, read the card only, then carry on.

This is a practice and revision aid for mocks, not something to use during a live interview.

## 5. Boundaries

- Chat only. Do not edit `data/*.js` or any app file, and do not offer to add the question to the bank.
- If the user replies "deeper" on a dive, expand that dive only, in the format of `skills/solve-step-by-step/reference/system-design.md` step 7 (reading it is fine here).
- If the user replies "code", hand off to `solve-step-by-step` for the Kotlin slice and its verification.
