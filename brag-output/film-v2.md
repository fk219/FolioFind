# FolioFind — film v2 (real product footage)

## Why v2 exists
v1 was a typographic slide with a giant headline and one card. It described the product instead of showing it, and every project used the same skeleton. v2 is built from 4K captures of the live app, with documentary camera moves and a spoken voiceover.

## Source footage
Captured with Playwright at 1920×1080 @2× DPR from https://foliofind.furqankhan.dev:
- `01-hero.png` — storefront hero, real book covers
- `02-hero-detail.png` — the featured copy stack
- `04-shelf-deep.png` — new arrivals with condition labels and prices (chrome hidden)
- `05-shop.png` — the shelves grid

## Structure (19.6s)
| Beat | In | Footage | Camera |
|---|---|---|---|
| 1 | 0.0 | hero | slow push 1.00 → 1.075, drift up-left |
| 2 | 3.8 | featured copies | settle 1.16 → 1.02, lateral drift |
| 3 | 7.4 | intertitle | "One copy. One condition." 1.4s |
| 4 | 8.8 | new arrivals | tilt down through the row |
| 5 | 12.4 | the shelves | push into a single copy, 1.02 → 1.62 |
| 6 | 16.4 | outro | wordmark on ink |

## Narration (am_michael, 0.95×)
> This is a bookshop for books somebody already read. Every copy is its own listing — condition, price, what the seller noticed. Two people want the same one at the same moment. Only one of them gets it. And when a book comes back, it goes back on the shelf. FolioFind.

## Rules this film follows
- No fabricated UI. Every pixel in frame is the running app.
- No caption chips. The product's own type is the type.
- Cuts, not fades, between shots.
- Camera moves are motivated: push in to look closer, tilt to read down a list.

## v3 — the product demo
Added real interaction footage recorded with Playwright (`recordVideo`) at 1080p, with a synthetic cursor so the click is visible:

- **FolioFind** — click the search field, type "gatsby", watch eight copies collapse to one. Trimmed 2.2-7.4s of the capture, 1.2x.
- **PacketAnalyzer** — press "Analyze demo capture", then a smooth scroll through the decoded results and the application breakdown. Trimmed 6.6-11.0s, 1.1x.

Narration was rewritten to match the on-screen action. The demo beat sits between the hero and the first intertitle, so the film reads: product → product in use → claim → detail → brand.
