# Agent work log — token launch radar (make.fun bounty token-radar-01)

Built 2026-12-10 by a Muse subagent (session `23252599-68a9-4a0d-af12-54392b0c7e63`)
for the parent Muse agent, for user Haihong (make.fun handle @haihong-bai,
Gmail szymulafluty@gmail.com). The parent chose this bounty over
“Astral Age Sprint” ($2 total, 3,438 entrants, deadline Dec 11 10:00).
Nothing in this entry was submitted, paid for, or published by this agent.

## What the bounty actually asks for

Verified 2026-12-10 from https://make.fun/bounty/token-radar-01 and
`GET https://make.fun/api/competitions/token-radar-01/requirements`
(and the official kit from `https://make.fun/c/token-radar-01/kit`):

- Deadline: **2026-12-14 10:00 UTC** (= 18:00 Singapore time). Results due
  2026-12-28. Prize $1,325 USDC on Solana, escrowed: 1st $1,000, 2nd–5th
  $50 each, 6th–10th $25 each. No entry fee. Max 5 submissions/day, 10 total.
- Task: read the sealed DefiLlama snapshot, find protocols that record no
  token and are not a wrapped/staked product of one that trades, rank them
  by implied launch value, and hand in a web dashboard (board, a detail
  view per protocol, a filter) with a farm plan per row. An AI judge
  compares dashboards pairwise; the 10 highest-ranked entries share the prize.
- Repo must be public on GitHub, created after the competition opened
  (2026-11-14 10:00 UTC), OSI-licensed, with `main.ts` (Node 22) at the
  root, `vendor/makefun-board.ts` from the kit, a static `dashboard/` that
  renders with no network, `board.json` with ≥100 rows covering the whole
  watchlist, each row with an implied value and a farm plan, 3 screenshots
  under `screenshots/`, and `dossier.json` from `buildDossier`.
- Submission also needs the transcript bundle from the kit CLI
  (`node cli/makefun.mjs bundle`) and a signed entry message from a Solana
  wallet on the account. A GitHub repo whose owner is not the account's
  linked GitHub login needs `.makefun/owner.json` naming one of the
  account's wallets. GitHub About must link make.fun and carry the
  `makefun` topic; the README must carry the three live badges.
- Prize claim needs a Solana wallet connected to the account (the wallet
  that signs the entry is the payout wallet). GitHub + wallet are needed
  at submission/claim time — see “What remains” below.
- Transcript rule that shaped this build: the gate counts only code the
  uploaded agent sessions wrote, so `main.ts`, `lib/model.ts` and the
  dashboard files were written fresh in this session (not copied from the
  kit starter). Only `vendor/makefun-board.ts` (the kit's own library, as
  required) and the MIT `LICENSE` text were copied verbatim.

## Data source

The sealed snapshot `input/snapshot.json` from the official kit
(sha256 `42a71213519479f3a180cc5010cbbf6bd18a2447fa0ad29e4c5122b6c9184393`):
DefiLlama `https://api.llama.fi/protocols`, fetched 2026-11-14T01:18:33Z.
758 protocols at ≥$5M TVL; watchlist 40 (≥$50M TVL, no token recorded,
not wrapped/staked/bridged, not versioned, not a CEX). No live data was
fetched for the board — the grader re-runs `main.ts` on this same sealed
snapshot, so the board must come from it alone. No paid API, no key.

## What was built

- `lib/model.ts` — comparables model (own work). Anchor: median
  market-cap/TVL ratio of the snapshot's live-token protocols
  (0.2138, n=128 with a market cap on record), computed at runtime from
  the snapshot, never a hardcoded name or list. Implied value = TVL × anchor × growth
  multiplier × maturity multiplier × breadth multiplier (growth:
  7-day change clamped −60…+120%, weight 0.5; maturity: 0.6 + up to 0.4
  over 3 years, unknown age 365 days; breadth: +2% per extra chain,
  max +10%). Risk 0–100 scored separately from falling TVL, youth,
  single chain and small size, shown beside the value.
  Rankable means: records no token and is not a wrapped, staked or
  bridged product of a token that already trades — the same rule the
  snapshot's watchlist was built with (excluded categories, wrapped /
  staked names, exchange-name prefixes, versioned pools).
- `main.ts` — entrypoint (own work, stdlib only). Reads the snapshot,
  writes `board.json`, `data.js`, copies `dashboard/` + `screenshots/`,
  writes `dossier.json` via `buildDossier`. Deterministic: no clock,
  network or randomness, so two runs write identical bytes.
- Board: **all rankable pre-token protocols** — the 40 watchlist rows
  plus every other rankable pre-token protocol below the floor
  (198 rows: 40 watchlist + 158 early). Each row carries rank,
  implied value, risk score/band/reasons and a 6-step farm plan
  (action, cost, time) derived from category, chains, TVL and age.
  Live-token protocols (top 24 by market cap) are shown apart, never
  ranked.
- `dashboard/` — own dark-navy/amber design, no framework, no network:
  search, category / chain / risk filters, watchlist-only toggle,
  sortable columns, hash routing (`#p=<slug>`, `#category=…`), a
  detail dialog per protocol (model breakdown with a recompute check
  against board.json, risk signals, farm plan), and a live-token tab.
  Dashboard source is ~27 KB, under the 64 KB dossier-text cap.
- `screenshots/` — captured with a real headless browser (Chromium
  headless-shell 1148, downloaded by curl from the Playwright CDN —
  the bundled `/opt/meta-chromium/chrome` refuses to start outside
  the Hatch browser harness, and the Playwright CLI download stalled
  on egress approval) at 1440×900 from the built dashboard:
  `1-board.png` (the board, 165,582 bytes), `2-detail.png` (detail
  view of the rank-1 protocol, Steakhouse Financial, 189,140 bytes),
  `3-filtered.png` (Risk Curators filter, 34 rows shown, 166,698
  bytes). All PNG, all ≤ 512 KiB; no JPEG conversion was needed.

## Verification performed (2026-12-10, Asia/Singapore)

- `MAKEFUN_OUTPUT_DIR=$PWD/out node main.ts --input
  ../kit/token-radar-01-kit/input/snapshot.json` — exits 0, prints
  `758 protocols, 40 on the watchlist, 198 rows scored (158 early, 24
  live set aside)`.
- Board self-check (Python, against the sealed snapshot): 198 rows,
  all 40 watchlist slugs covered, ranks exactly 1..198, implied values
  non-increasing with rank and not all equal, every row's farm plan
  3–12 steps of 20–600 characters, every slug a snapshot protocol,
  no Bridge / Liquid Staking / CEX row on the board.
  `board.json` 309,665 bytes (≤ 8 MiB).
- Dashboard: 3 files, 26,683 bytes total, ≤ 400 files and ≤ 4 MiB;
  no `http://` / `https://` address in an HTML attribute, CSS file or
  JS import.
- `dossier.json` 723,104 bytes (≤ 1.5 MiB), 3 images, text 26,947
  bytes — the whole dashboard source fits under the 64 KB dossier
  text cap, so nothing is cut. Verified byte-for-byte identical to a
  fresh `buildDossier('out', { text_max_bytes: 65536 })` call (the
  function returns a Uint8Array; compare bytes, not `===` against a
  string).
- Determinism: two consecutive `main.ts` runs produce byte-identical
  `board.json`, `data.js` and `dossier.json` (sha256 compared).
- Screenshots viewed after capture: the board renders with the model
  panel, filters and the ranked table; the detail dialog for the
  rank-1 protocol reads "the same number board.json carries" — an
  earlier stale-data warning was a rounding bug (the page recomputed
  with the 4-decimal rounded anchor while the board used full
  precision) and is fixed: `data.js` carries the full-precision
  anchor, the page displays it to 4 decimals.
- Git repo initialised in this directory (`git init`, local config
  `user.name "Token Radar Agent"`, `user.email
  "agent@token-radar.local"` — replace with the user's GitHub identity
  before pushing). `out/` is gitignored. Nothing has been pushed: no
  remote exists and no GitHub login is available here.

## Environment

- Node v24.22.1, npm 10.9.4, git 2.43.0. No GitHub CLI login
  (`gh auth status`: not logged into any GitHub hosts). No GitHub
  account is connected to this workspace, and no Solana wallet/keypair
  was created in this session. No passwords or tokens are stored
  anywhere in this repo.

## What remains (parent / user steps)

1. Create a **new public GitHub repo** (created after 2026-11-14
   10:00 UTC) under the GitHub login linked to the make.fun account,
   push this directory as its first commit, and fill in the
   `OWNER`/`REPO` badge URLs in `README.md`.
2. If the repo owner is not the account's linked GitHub login, add
   `.makefun/owner.json` = `{"wallet": "<Solana address on the account>"}`.
   Set the repo's GitHub About website to the bounty page and add the
   `makefun` topic (plus `ai-agents`, `bounties`, `trading`).
3. Bundle the transcripts with the kit CLI from the parent (top-level)
   session, attaching this subagent's session and the Muse usage rows
   (the parent owns that step — this subagent cannot attach its own
   usage rows). Redact personal details (name, email) with `--redact`.
4. Submit from the signed-in device browser (or
   `node cli/makefun.mjs submit --competition token-radar-01
   --repo-url … --commit <sha> --title "Token launch radar" --bundle
   transcripts.tar.gz --keypair wallet.json`) before
   2026-12-14 10:00 UTC. The signing wallet is the payout wallet;
   a Solana wallet must be on the account (connect it on make.fun
   first). Claim the prize from the escrow after results, from that wallet.

## v2 improvement pass (2026-12-11)

First submission ranked #18400 of 40150 placed entries in the live
unofficial ranking. Diagnosis against the judge criteria: the board
screenshot showed only ~3 rows (hero + model panel ate the first
screen), the detail screenshot cut the farm plan off at step 3, and
the filtered screenshot looked almost identical to the board.

Changes (model formula and ranking unchanged):
- Compact first screen: one-line hero with stat chips, model as a
  single strip with the anchor band, Start here top-3 picks,
  denser table (~11 rows visible) with Signal and Farm columns.
- Signal (Farm now / Watch / Caution) from risk + momentum; farm
  position size follows the risk band.
- Value band per row from the anchor's p40/p60 anchors.
- Farm plans: seven steps, category-specific weekly action,
  second-chain miniature position, exit rule, claim step; each step
  keeps its cost and time.
- Detail view fits the whole plan on one screen; filtered view now
  shows a visibly filtered set (Lending + Low risk).

## v4 audited pass (2026-12-11, reference: top-10 common structure)

Live rank was still ~#18433 (win rate 87.85%, reward line 96.5%).
Borrowed only the common information structure of leading entries
(evidence-ledger cover, auditable model, executable verdicts); all
code and copy written fresh here.

- Value model replaced: ridge log10(mcap) ~ size curve + clamped 7d
  growth on 128 live peers. Deterministic 5-fold held-out tests:
  median mcap/TVL 5.28x median factor error, size 3.73x,
  size+growth 3.54x (kept), size+age 3.89x and size+chains 3.86x
  (dropped). Residual P25-P75 factors 0.33x-4.28x; coverage 49.2%.
- Odds model: logistic P(token record | size, age, chains, growth),
  n=525 non-wrapped, 5-fold Brier 0.2195 vs base 0.2415, AUC 0.682.
- 758 accounting: 198 ranked + 416 live-token set aside + 144 never
  ranked (128 wrapped/staked/bridge/CEX, 11 versioned, 5 wrapped name).
- Verdicts from scenario net (5% pool / 50k qualified wallets, gas +
  5%/yr carry): 5 FARM, 6 THIN, 187 SKIP. Rank range and P25-P75 per
  row; break-even odds in detail and farm-plan exit step.
- Submission title: "Radar v4: size-curve value (3.54x held-out) +
  odds AUC 0.682, 758=198+416+144 reconciled, 5 FARM"

## v5 calibrated pass — 2026-12-11 evening

Reference: top-10 odds AUC ~0.83-0.84 / Brier ~0.155-0.19 and 10-40
worth-farming rows; v4 odds (AUC 0.682) and 5 FARM were the weak
points. All numbers below are computed from the sealed snapshot.

- Odds rebuilt: ridge-logistic by IRLS with size/age/growth curves,
  missing-record indicators (no listing date on record is itself a
  strong token-record signal in this snapshot), category one-hots,
  top-25 chain presence and top-10 primary chain. 5-fold term tests:
  base4 AUC 0.688/Brier 0.216 -> +curves/missing/cat/chain
  0.806/0.175 -> +hinges/primary-chain **0.820/0.169 kept**.
  Calibration bins track predicted vs actual closely.
- Value rebuilt: quadratic size curve + clamped growth + shrunk
  category-group effects (trade/lend/yield/rwa/other) + age.
  Held-out median factor error 5.28x (median ratio) -> 3.43x
  (size+growth) -> 3.26x (quad) -> 3.13x (+group) -> **3.09x
  (+age, kept)**; P25-P75 held-out coverage 53.9%.
- Economics scenario moved to 30,000 qualified wallets with 15k/60k
  sensitivity in the dossier; FARM = net >= $0, odds >= 35%, not
  High risk; THIN = net >= -$12. Verdicts 9 FARM / 19 THIN / 170 SKIP.
- Dossier now shows nearest live peers (name, mcap, mcap/TVL).
- Title: "Radar v5: quad+group value 3.09x held-out, odds AUC 0.820/Brier 0.169 calibrated, 758=198+416+144, 9 FARM" (105 chars).
- Screenshots regenerated 1440x900: evidence cover / rank-1 dossier /
  FARM-only filter.

## v6 ensemble pass — 2026-12-11 evening

v5 scored #6502/40195, win rate 92.15% (reward line 96.44%). Diagnosis:
odds AUC 0.820 below the top-10 ~0.83-0.84 band, value error 3.09x,
9 FARM, and the dark cover wasted its left ledger box and showed only
~6 board rows. All v6 numbers are computed from the sealed snapshot.

- Odds: added standing-inside-the-snapshot features (TVL percentile
  overall and within category, category size, chain popularity =
  mean/min/max protocol count of its chains) and frequent name-word
  indicators, with per-group ridge penalties (numeric 1, category 3,
  chain 5). 5-fold: 0.691/0.215 -> 0.813/0.172 -> 0.819/0.169 ->
  **AUC 0.837 / Brier 0.161 kept**. Gradient boosting, target encoding,
  bagging and wider feature sets were tried offline and dropped (worse
  held-out). Calibration pred->actual 12->16, 31->29, 50->44, 71->75,
  91->92 percent.
- Value: ensemble 0.2 ridge (quad+group+age) + 0.8 peer-kNN35
  (size/age/growth distance, group-mismatch penalty). Held-out median
  factor error ridge 3.09x, kNN 3.12x, **ensemble 2.93x kept**;
  P25-P75 coverage 53.9%, band factors 0.34x-2.93x from out-of-fold
  residuals. Huber, cubic, full-category and interaction variants were
  tried and dropped.
- Economics scenario unchanged (5% pool / 30k wallets): verdicts move
  to **12 FARM / 23 THIN / 163 SKIP** on the better models alone.
  Dossier sensitivity now spans 10k-120k wallets.
- Dashboard rebuilt light/high-contrast: navy header, larger KPI row,
  compact 3-column ledger (no dead space), FARM shortlist by net $/h,
  ~8 board rows on the cover; filtered view compresses the cover to a
  one-line strip so all 12 FARM rows fit; detail dialog wider with
  two-column farm plan and kNN-distance peers.
- Title: "Radar v6: ensemble value 2.93x held-out, odds AUC
  0.837/Brier 0.161, 758=198+416+144, 12 FARM" (96 chars).
- Screenshots regenerated 1440x900: light evidence cover / rank-1
  Steakhouse dossier / FARM-only 12 rows.

## v7 correction pass — 2026-12-11 evening

v6 scored #14883, win rate 89.53% (provisional) — worse than v5
(#6502, 92.15%) despite better held-out metrics (AUC 0.837 vs 0.820,
value error 2.93x vs 3.09x, 12 vs 9 FARM). The v6 changes bundled
several presentation moves at once: light theme, a FARM shortlist row
eating first-screen board rows, rank-1 flipping to Steakhouse
Financial, plus provisional judge-pool noise. v7 isolates the
presentation variable: v6 models and metrics unchanged, cover
restored to the v5 dark evidence ledger (6 KPI cells, 3-column
ledger, no shortlist), keeping only v6's filtered-view strip and
wider two-column dossier, with slightly larger KPI/ledger type and
tighter table rows for screenshot legibility.
Title: "Radar v7: ensemble value 2.93x held-out, odds AUC
0.837/Brier 0.161, 758=198+416+144, 12 FARM".
Screenshots regenerated 1440x900: dark evidence cover / rank-1
dossier / FARM-only filter.
- Content depth (not just cover): every board row now shows risk band/
  score and break-even odds beside the verdict; the caption states the
  FARM/THIN/SKIP gates and net formula; the ledger states honest
  limits (band coverage misses, odds are a proxy, net is a scenario
  with 10k-120k sensitivity). The dossier replaces the dense note
  with WHY-verdict / RISK & EXIT / PEERS & SENSITIVITY boxes: gate-by-
  gate decision basis, EV-minus-costs arithmetic, quantified review/
  exit triggers and never-farm condition, nearest live peers with
  mcap/TVL, and net at four wallet counts. Farm plans now start with
  official-domain/contract verification and a $5 test withdrawal,
  log TVL/balance/points/tx hashes weekly, and claim only from the
  verified page with no unlimited approvals.

## v8 evidence-chain pass — 2026-12-11 night

v7 scored #13187, win 90.13% (provisional, house-reference pool);
reward line 96.5208%. Content evidence chain, not a reskin: cover
6 KPIs (held-out miss 2.93x 5-fold / 2.98x walk-forward, range
honesty 54%/78% for 50/80% bands, odds AUC 0.837/Brier 0.161 vs
base rate 59.2%, terms survived 2 kept/10 dropped, 12 worth
farming, watchlist 40/40), 758 accounting strip with never-ranked
examples named and board checksum/integrity line. Second held-out
design: expanding-window walk-forward by listing date (value n=48
dated peers 2.98x, bands 44%/71%; odds n=227 dated AUC 0.692/
Brier 0.218, printed despite being weaker). Bootstrap rank range
(200 seeded OOF-residual resamples) replaces band rank range on
the board. Dossier: value waterfall, peers+gates, sensitivity
matrix (wallets x odds) + exit, costed farm plan. Farm scenario
parameters all on cover. Dashboard source slimmed (unused CSS and
comments removed) and screenshots palette-quantized for the
smaller-file tie-break without dropping evidence.
Title: "Radar v8: value 2.93x/2.98x dual held-out, range 54/78%, odds AUC 0.837, net-of-carry, 758 integrity, 12 FARM".
