# Hyperframes Composition Brief: FolioFind

## Objective
Create a short launch-style brag video for FolioFind with voiceover and captions.

## Output
- Composition directory: `E:\FKodeLabs\Portfolio Projects\FolioFind\brag-output\composition\`
- Rendered video: `E:\FKodeLabs\Portfolio Projects\FolioFind\brag-output\brag.mp4`
- Format: landscape — 1920×1080
- Duration: ~18.6s (flex to VO; never past 25s)

## Source Material
- Project root: `E:\FKodeLabs\Portfolio Projects\FolioFind`
- Primary files read: `README.md`, `docs/case-study.md`, `frontend/src/index.css`
- Product name: FolioFind
- Tagline / strongest claim: "A bookshop, not a stock count." — one copy is one document; the claim is a conditional update
- Key UI or visual moment to recreate: the AVAILABLE → RESERVED flip under two buyer clicks
- Copy that must appear verbatim:
  - "AVAILABLE" / "RESERVED"
  - "findOneAndUpdate({ status: \"available\" })"
  - "A bookshop, not a stock count."

## Creative Direction
- Tone preset: polished
- Creative direction: a reading room with ledgers — warm paper, ruled lines, brass and deep green
- Interpretation: shopkeeper's calm; the lock's decision is the one dramatic second
- Angle: concurrency handled honestly — one copy, one lock, one winner
- Hook: "Two buyers. One copy."
- Outro: "FolioFind. A bookshop, not a stock count."
- Avoid: generic e-commerce grids, invented payment claims

## Visual Identity
- Background: #f1eee6; parchment #e2ddcf
- Text: #17201b; muted rgba(23,32,27,0.68)
- Accent: #274c3d (deep green), #a77d42 (brass), #6c7357 (olive)
- Fonts: Playfair Display (serif display), Inter (body), IBM Plex Mono (data)
- Visual references: shelf cards, ledger rails, brass tags, ruled paper

## Storyboard
1. Hook — 3.4s — "Two buyers." / "One copy." + brass rule
2. The shelf — 4.4s — shelf card; two clicks; AVAILABLE → RESERVED
3. The lock — 4.2s — mono code types; winner + conflict rows
4. The lifecycle — 3.8s — pending → paid → fulfilled; cancel returns to AVAILABLE
5. Outro — 2.8s — "FolioFind." / "A bookshop, not a stock count."

## Audio
- Audio role: warm shop-floor bed
- Audio arc: quiet → drama at the flip → factual → resolution → fade
- Music: `assets/music/happy-beats-business-moves-vol-9-by-ende-dot-app.mp3`
- Music treatment: volume ~0.10, fade out last 1.5s
- Music cue guidance: detect via `npx hyperframes beats`; lock the RESERVED flip
- Audio-reactive treatment: none
- Audio-coupled moments:
  - Scene 1 — rule tick
  - Scene 2 — tick per click, flip hit
  - Scene 3 — tick per result row
  - Scene 4 — tick per lifecycle step
  - Scene 5 — low landing
- SFX selection guidance: soft ticks; one flip hit
- SFX analysis guidance: brag skill `assets/sfx/sfx-analysis.md`
- Audio files: music → `composition/assets/music/`; VO → `composition/assets/voiceover.wav`

## Voiceover
- Enabled. `af_heart` via `npx hyperframes tts`; script in brag-plan.md

## Captions
- Five drops bottom-left synced to VO (text in brag-plan.md § Captions)

## Hyperframes Instructions
Load `hyperframes`, `hyperframes-registry`, `hyperframes-cli`, `media-use`.

Requirements:
- Real UI recreation: shelf card + the lock line + lifecycle rail
- Text readable; floors honored
- 15–25s; flex to VO
- Music/SFX layer; music ducks
- Beat locks: RESERVED flip + first result row (±0.15s)
- No audio-reactive
- Fonts: use Playfair Display / Inter / IBM Plex Mono (auto-resolved)
- `hyperframes check` before render — fix every error including contrast
- Local only
