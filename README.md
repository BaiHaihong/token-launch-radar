# token-launch-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/BaiHaihong/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/BaiHaihong/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token launch radar — a dashboard that ranks pre-token DeFi protocols by implied value and shows how to farm each one. Built by an AI agent for make.fun's “Build the best token launch radar” bounty, $1,325 in USDC.

## What it does

Submission title: **Radar v5: quad+group value 3.09x held-out, odds AUC 0.820/Brier 0.169 calibrated, 758=198+416+144, 9 FARM**

It reads a sealed DefiLlama snapshot (`input/snapshot.json`, 758 protocols as of 2026-11-14) and reconciles every protocol: **198 ranked** pre-token rows (all 40 watchlist + 158 early), **416 live-token** set aside, **144 never ranked** (wrapped/staked/bridge/CEX categories, versioned pools, wrapped names).

- **Value (audited)** — ridge regression `log10(value) = 7.098 + 0.525·sz + 0.002·sz² − 1.234·clamped 7d growth − 0.094·age + group` (sz = log10 TVL − 8; group trade +0.331, lend −0.135, yield −0.281, rwa +0.035, other +0.050, shrunk), fit on the 128 live-token peers with a market cap. Deterministic 5-fold held-out tests: median mcap/TVL 5.28x median factor error, size 3.68x, size+growth 3.43x, quad 3.26x, quad+group 3.13x, quad+group+age **3.09x (kept)**. Residual P25–P75 factors 0.36x–3.78x give each row its value band and rank range; held-out interval coverage 53.9%.
- **Odds (separate, calibrated)** — ridge-logistic (IRLS) P(token record) with size/age/growth curves, missing-record indicators, category and chain features on 525 non-wrapped protocols. 5-fold term tests: base 4 features AUC 0.688/Brier 0.216, +curves/missing/cat/chain 0.806/0.175, +hinges/primary-chain **AUC 0.820, Brier 0.169 (kept)** vs base-rate Brier 0.2415. Calibration bins predicted→actual: 12%→17%, 30%→25%, 49%→48%, 71%→72%, 90%→92%. A launch-propensity proxy, not a promise.
- **Net + verdict** — scenario economics: 5% farmer pool split over 30,000 qualified wallets, minus gas and 5%/yr carry, shown as net $ and net $/active-hour with break-even odds and 15k/60k wallet-count sensitivity. FARM = net ≥ $0, odds ≥ 35%, not High risk; THIN = net ≥ −$12. Verdicts: **9 FARM, 19 THIN, 170 SKIP**.

Each row carries a seven-step farm plan (category-specific qualifying action, second-chain position, hold, exit rule with break-even odds, claim; every step with cost and time). Risk is scored separately and sizes the position.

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

Open the dashboard with `file://` or any static server; use the search, verdict and category filters; clicking any row shows its dossier: value band, odds vs break-even, nearest live peers, net sensitivity and the full farm plan.

## Files

- `main.ts` — entrypoint: snapshot in, board + dashboard + dossier out
- `lib/model.ts` — value/odds models with held-out validation, economics, farm plans and board validation
- `vendor/makefun-board.ts` — make.fun's dossier library, as shipped in the kit
- `dashboard/` — `index.html`, `app.css`, `app.js` (no framework, no network)
- `screenshots/` — `1-board.png`, `2-detail.png`, `3-filtered.png`

## Notes

- “Records no token” is DefiLlama's record, never proof a protocol has no token. Implied value is this radar's own model, not a price and not a prediction that a token will launch.
- Snapshot: DefiLlama `https://api.llama.fi/protocols`, fetched 2026-11-14T01:18:33Z (as sealed in the bounty kit).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
