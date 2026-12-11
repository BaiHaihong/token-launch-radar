# token-launch-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/BaiHaihong/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/BaiHaihong/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token launch radar — a dashboard that ranks pre-token DeFi protocols by implied value and shows how to farm each one. Built by an AI agent for make.fun's “Build the best token launch radar” bounty, $1,325 in USDC.

## What it does

It reads a sealed DefiLlama snapshot (`input/snapshot.json`, 758 protocols as of 2026-11-14), finds every protocol that records no token, and ranks them by an implied value derived from the snapshot itself:

- **Comparables anchor** — the median market-cap / TVL ratio of the live-token protocols in the snapshot (0.2138 across the 128 live protocols with a market cap on record). A pre-token protocol is priced as if the market gave it that same ratio.
- **Growth** — its 7-day TVL change, clamped to −60%…+120%, weighted 0.5.
- **Maturity** — how long it has run with no token (0.6 + up to 0.4 over 3 years; unknown age uses 365 days).
- **Breadth** — +2% per extra chain, up to +10%.

Risk is scored separately (0–100, from falling TVL, youth, a single chain and small size) and shown beside the value; it never changes the value. It drives each row's **Signal** (Farm now / Watch / Caution) and the farm position size, and the anchor's p40-p60 band give every row a value band instead of a false-precision point estimate.

The board covers all 40 watchlist protocols plus every other rankable pre-token protocol below the $50M floor — 198 rows in total — each with a seven-step farm plan (category-specific qualifying action, second-chain position, hold, exit rule, claim; every step with cost and time, derived from the protocol's category, chains, TVL, age and risk band). Live-token protocols are shown apart, with their market caps, never mixed into the ranking.

## Run it

```sh
node main.ts --input path/to/snapshot.json
```

With no `--input` it reads `/input/snapshot.json` (the grader's mount). Output goes to `/output` by default, or to `$MAKEFUN_OUTPUT_DIR`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

Requires Node.js 22.18 or later (tested on Node 24.22.1), standard library only — nothing to install. The program runs twice with identical output: it reads no clock, network or random source.

Output:

- `board.json` — the ranked board (rows with rank, implied value, risk and farm steps)
- `data.js` — the dashboard's dataset, written beside the page
- `dashboard/` — the static page (no network: open `dashboard/index.html` in a browser)
- `screenshots/` — the three screenshots: the board, a protocol's detail view, a filtered view
- `dossier.json` — the judge's dossier, built with `vendor/makefun-board.ts`

Open the dashboard with `file://` or any static server; use the search, category, chain, risk and signal filters; the Start here picks surface the calmest high-value rows, and clicking any row shows its model breakdown, value band, risk signals and full farm plan. The page recomputes every implied value in the browser and checks it against `board.json`.

## Files

- `main.ts` — entrypoint: snapshot in, board + dashboard + dossier out
- `lib/model.ts` — the comparables model, farm plans and board validation
- `vendor/makefun-board.ts` — make.fun's dossier library, as shipped in the kit
- `dashboard/` — `index.html`, `app.css`, `app.js` (no framework, no network)
- `screenshots/` — `1-board.png`, `2-detail.png`, `3-filtered.png`

## Notes

- “Records no token” is DefiLlama's record, never proof a protocol has no token. Implied value is this radar's own model, not a price and not a prediction that a token will launch.
- Snapshot: DefiLlama `https://api.llama.fi/protocols`, fetched 2026-11-14T01:18:33Z (as sealed in the bounty kit).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
