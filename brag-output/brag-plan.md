# Brag Plan: FolioFind

## What is this app?
A second-hand bookshop where every listing is one physical copy with its own condition, price, seller, and reservation state. Buyers claim copies with a conditional-update lock; orders record a real lifecycle; a sweeper releases expired reservations; an admin ledger runs the shop.

## The angle
One copy is one document — not a title with a stock count. Concurrency is the story: two buyers, one lock, one winner.

## Hook (first 2-3 seconds)
"Two buyers. One copy." on paper stock with brass rules.

## Key moments (the middle)
- A shelf card: title, condition ("Good — foxed edges"), price, brass "AVAILABLE" tag.
- Both buyer chips click; the status flips to "RESERVED" for one, and the other gets a conflict.
- The lock, verbatim: `findOneAndUpdate({ status: "available" })` types itself out.
- The lifecycle rail: pending → paid → fulfilled; cancel returns the copy to "AVAILABLE".

## Outro / punchline
"FolioFind." then "A bookshop, not a stock count."

## User flow worth showing
Claim: two buyers click → conditional update decides → loser conflict → lifecycle → cancel returns the copy.

## Voiceover script
1. "Two buyers. One copy. Same second." (~2.8s)
2. "One copy is one document — condition, price, seller, reservation state." (~4.5s)
3. "The claim is a conditional update. One winner. One conflict." (~4s)
4. "Pending, paid, fulfilled — and cancel returns the copy to the shelf." (~4s)
5. "FolioFind. A bookshop, not a stock count." (~3s)

## Tone
- Preset: polished
- Creative direction: a reading room with ledgers — warm paper, ruled lines, brass and deep green
- Interpretation: shopkeeper's calm; one dramatic second when the lock decides

## Format: landscape — 1920×1080
## Duration: ~18.6s (flex to VO)

## Visual identity (from the project)
- Background: #f1eee6 (paper); parchment #e2ddcf
- Text: #17201b (ink); muted rgba(23,32,27,0.68)
- Accent: #274c3d (deep green), #a77d42 (brass), #6c7357 (olive)
- Fonts: display serif (Playfair stand-in for Fraunces); Body: Inter; Mono: IBM Plex Mono
- Strongest visual element: the AVAILABLE → RESERVED flip and the two-buyer click

## Share copy (draft)
FolioFind: a second-hand bookshop where every listing is one physical copy — its own condition, price, seller, and reservation state. Two buyers, one lock, one winner. Cancel or refund returns the copy to the shelf.

## Audio direction
- Role: warm shop-floor bed
- Music: happy-beats-business-moves-vol-9
- Music treatment: volume ~0.10, fade out last 1.5s
- Music cue guidance: detect via `npx hyperframes beats`; lock the RESERVED flip
- Audio-reactive treatment: none
- SFX posture: soft ticks; one lock hit
- Audio-coupled moments: buyer clicks, the flip, lifecycle steps
- Restraint rule: quiet shop; the lock decides the one hit

## Captions (drops, bottom-left)
1. "Two buyers. One copy."
2. "One document, one copy."
3. "One winner. One conflict."
4. "Cancel returns it to the shelf."
5. "A bookshop, not a stock count."

## Storyboard

### Scene 1 — Hook — 3.4s
Paper with ruled lines. "Two buyers." ink; "One copy." deep green. Brass rule draws. VO 1. Caption 1.
Sequential/interaction: none
Audio intent: quiet open
Audio-coupled idea: rule tick
Music: low
Transition mood: soft → Scene 2

### Scene 2 — The shelf — 4.4s
A shelf card: mono shelf code, serif title "The Horizon Reader", condition line, price "£8.50", brass tag "AVAILABLE". Two buyer chips slide in from both sides and click. The tag flips to "RESERVED" (deep green). VO 2. Caption 2.
Sequential/interaction: yes — clicks, flip
Audio intent: the drama
Audio-coupled idea: tick per click, flip hit
Music: continues
Transition mood: clean → Scene 3

### Scene 3 — The lock — 4.2s
Kicker "THE LOCK". Mono code types itself: `findOneAndUpdate({ status: "available" })`. Two result rows: "buyer A → reserved" (green check) and "buyer B → 409 conflict" (brass x). VO 3. Caption 3.
Sequential/interaction: yes — code typing, two results
Audio intent: factual payoff
Audio-coupled idea: tick per row
Music: continues
Transition mood: clean → Scene 4

### Scene 4 — The lifecycle — 3.8s
Kicker "ORDER LIFECYCLE". A rail: PENDING → PAID → FULFILLED (brass dots, ink line). Then a cancel arc loops back with the copy tag returning to "AVAILABLE". VO 4. Caption 4.
Sequential/interaction: yes — rail steps, return arc
Audio intent: resolution
Audio-coupled idea: tick per step
Music: low
Transition mood: soft → Scene 5

### Scene 5 — Outro — 2.8s
"FolioFind." + "A bookshop, not a stock count." VO 5. Caption 5. Music fades.
Sequential/interaction: none
Audio intent: resolution
Audio-coupled idea: low landing
Music: fades

**Music mood for this video:** warm, shop-floor
**Audio summary:** quiet bed; the RESERVED flip is the one hit.
