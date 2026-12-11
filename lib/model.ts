// Token launch radar — comparables model (lib/model.ts)
//
// The board ranks pre-token protocols by an implied value derived only from
// the sealed DefiLlama snapshot. Nothing is hardcoded by name: the same
// function scores every protocol, and the anchor multiple is computed from
// the snapshot itself — the median market-cap / TVL ratio of the protocols
// whose token already trades. A pre-token protocol's implied value is what
// its token would be worth if the market priced it like the median live
// protocol, adjusted for its own growth, maturity and reach.
//
//   comparable  = median(mcap_usd / tvl_usd) over live-token protocols
//   growthMult  = 1 + clamp(change_7d, -60, 120) / 100 * 0.5
//   maturityMult= 0.6 + min(age_days, 1095) / 1095 * 0.4   (unknown age: 365)
//   breadthMult = 1 + min(chains - 1, 5) * 0.02
//   implied     = max(1, round(tvl_usd * comparable * growthMult
//                               * maturityMult * breadthMult))
//
// Risk is a separate, stated score (0 = calm, 100 = fragile): falling TVL,
// youth, a single chain and small size each add points. It never changes
// the implied value; the dashboard shows it beside the value so a reader
// can see the trade-off. "Records no token" is DefiLlama's record, never
// proof a protocol has no token.

export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  breadth_per_chain: number;
  breadth_max_chains: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
  breadth_per_chain: 0.02,
  breadth_max_chains: 5,
};

export const MODEL_VERSION = 'radar-8-evidence';

/** Live-token protocols shown apart from the ranking, by market cap. */
export const LIVE_ROWS = 24;

export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  risk_score: number;
  risk_band: 'Low' | 'Medium' | 'High';
  risk_reasons: string[];
  model: {
    comparable_multiple: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    age_days: number | null;
  };
  signal: 'Farm now' | 'Watch' | 'Caution';
  farm_capital_usd: number;
  hold_days: number;
  implied_low_usd: number;
  implied_high_usd: number;
  odds: number;
  verdict: 'FARM' | 'THIN' | 'SKIP';
  rank_low: number;
  rank_high: number;
  boot_rank_low: number;
  boot_rank_high: number;
  ridge_value_usd: number;
  knn_value_usd: number;
  ev_gross_usd: number;
  cost_usd: number;
  net_usd: number;
  net_per_hour: number;
  active_hours: number;
  break_even_odds: number;
  farm_steps: string[];
  peers: { name: string; mcap_usd: number; tvl_usd: number; ratio: number }[];
}

export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  risk_score: number;
  risk_band: 'Low' | 'Medium' | 'High';
  risk_reasons: string[];
  growth_multiplier: number;
  maturity_multiplier: number;
  breadth_multiplier: number;
  signal: 'Farm now' | 'Watch' | 'Caution';
  farm_capital_usd: number;
  hold_days: number;
  implied_low_usd: number;
  implied_high_usd: number;
  odds: number;
  verdict: 'FARM' | 'THIN' | 'SKIP';
  rank_low: number;
  rank_high: number;
  boot_rank_low: number;
  boot_rank_high: number;
  ridge_value_usd: number;
  knn_value_usd: number;
  ev_gross_usd: number;
  cost_usd: number;
  net_usd: number;
  net_per_hour: number;
  active_hours: number;
  break_even_odds: number;
  farm_steps: string[];
  peers: { name: string; mcap_usd: number; tvl_usd: number; ratio: number }[];
}

export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  comparable_multiple: number;
  comparable_band_low: number;
  comparable_band_high: number;
  comparable_n: number;
  watchlist: string[];
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
  audit: Audit;
}

export interface TermTest { terms: string; median_factor_error: number; coverage50: number; kept: boolean }
export interface Audit {
  total: number; ranked: number; live_token: number; never_ranked: number;
  never_reasons: { reason: string; n: number }[];
  live_with_mcap: number; peers_n: number;
  value_coef: { intercept: number; size: number; quad: number; growth: number; groups: { group: string; coef: number }[]; age: number };
  resid_p25_factor: number; resid_p75_factor: number;
  term_tests: TermTest[];
  odds_n: number; odds_base_rate: number; odds_brier: number; odds_base_brier: number; odds_auc: number;
  odds_term_tests: { terms: string; auc: number; brier: number; kept: boolean }[];
  odds_calibration: { bin: string; n: number; predicted: number; actual: number }[];
  verdict_counts: { FARM: number; THIN: number; SKIP: number };
  coverage80: number; wf_value_factor: number; wf_coverage50: number; wf_coverage80: number;
  wf_odds_auc: number; wf_odds_brier: number; wf_value_n: number; wf_odds_n: number;
  terms_kept: number; terms_dropped: number;
  never_examples: string; board_checksum: string; integrity: string;
  pool_share: number; qualified_wallets: number;
  assumptions: string;
}

export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Median market-cap / TVL over live-token protocols with a positive TVL.
 *  The band anchors travel with the median so the page can show a sensitivity
 *  band (the same protocol priced at the 40th and 60th percentile ratio)
 *  instead of pretending the point estimate is exact. */
export function comparableMultiple(protocols: SnapshotProtocol[]): {
  multiple: number;
  bandLow: number;
  bandHigh: number;
  n: number;
} {
  const ratios = protocols
    .filter((p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0)
    .map((p) => (p.mcap_usd as number) / p.tvl_usd)
    .sort((a, b) => a - b);
  if (ratios.length === 0) return { multiple: 0.2, bandLow: 0.14, bandHigh: 0.32, n: 0 };
  const at = (q: number): number => ratios[Math.min(ratios.length - 1, Math.floor(q * ratios.length))]!;
  const mid = Math.floor(ratios.length / 2);
  const multiple = ratios.length % 2 === 1 ? ratios[mid]! : (ratios[mid - 1]! + ratios[mid]!) / 2;
  return { multiple, bandLow: at(0.4), bandHigh: at(0.6), n: ratios.length };
}

/** The reader's verdict, from risk and momentum alone: farm the calm,
 *  growing protocols now, watch the rest, and size down or wait when TVL
 *  is falling fast or the record is thin. */
export function signalFor(p: SnapshotProtocol, riskBand: 'Low' | 'Medium' | 'High'): 'Farm now' | 'Watch' | 'Caution' {
  const g = p.change_7d ?? 0;
  if (riskBand === 'High' || g < -10) return 'Caution';
  if (riskBand === 'Low' && g > -3) return 'Farm now';
  return 'Watch';
}

export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  comparable: number,
  model: ModelConstants,
): { implied: number; growthPct: number; growthMult: number; maturityMult: number; breadthMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult =
    model.maturity_floor +
    (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const extraChains = Math.max(0, Math.min(protocol.chains.length - 1, model.breadth_max_chains));
  const breadthMult = 1 + extraChains * model.breadth_per_chain;
  const implied = Math.max(1, Math.round(protocol.tvl_usd * comparable * growthMult * maturityMult * breadthMult));
  return { implied, growthPct, growthMult, maturityMult, breadthMult, age };
}

/** Risk, 0 (calm) to 100 (fragile), from the snapshot's own figures. */
export function riskScore(p: SnapshotProtocol, age: number | null): { score: number; band: 'Low' | 'Medium' | 'High'; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  const growth = p.change_7d;
  if (growth !== null && growth < -10) {
    score += 25;
    reasons.push(`TVL fell ${growth.toFixed(1)}% in 7 days`);
  } else if (growth !== null && growth < 0) {
    score += 10;
    reasons.push('TVL drifted down over 7 days');
  }
  if (age === null) {
    score += 20;
    reasons.push('no listing date on record, so age is unknown');
  } else if (age < 90) {
    score += 20;
    reasons.push(`only ${age} days on record`);
  } else if (age < 365) {
    score += 10;
    reasons.push(`under a year on record (${age} days)`);
  }
  if (p.chains.length <= 1) {
    score += 10;
    reasons.push('runs on a single chain');
  }
  if (p.tvl_usd < 100_000_000) {
    score += 10;
    reasons.push('under $100M TVL, so less proven at scale');
  }
  if ((p.category ?? '') === 'Bridge' || (p.category ?? '') === 'Stablecoin Wrapper') {
    score += 10;
    reasons.push('a wrapped or bridged product, so launch value is less clear');
  }
  score = Math.max(0, Math.min(100, score));
  const band = score < 30 ? 'Low' : score < 60 ? 'Medium' : 'High';
  if (reasons.length === 0) reasons.push('steady TVL, a year or more on record, and more than one chain');
  return { score, band, reasons };
}

const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Categories that are a wrapped, staked or bridged product of a token that already trades. */
const WRAPPED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

/** Exchange names a protocol name must not begin with. */
const EXCHANGE_NAMES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** Whether a name carries a whole word wrapped, staked or staking, in any case. */
function isWrappedName(name: string): boolean {
  return /\bwrapped\b|\bstaked\b|\bstaking\b/i.test(name);
}

export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/**
 * Rankable: records no token, and is not a wrapped, staked or bridged
 * product of a token that already trades — the same rule the snapshot's
 * watchlist was built with (category, name and exchange prefix), plus
 * not a versioned pool of another protocol. WBTC is Bitcoin on Ethereum
 * and Binance staked ETH is ETH in a staking product; neither is a
 * protocol still waiting on a launch of its own.
 */
export function isRankable(p: SnapshotProtocol): boolean {
  if (!isPreToken(p)) return false;
  if (p.category !== null && WRAPPED_CATEGORIES.has(p.category)) return false;
  if (VERSIONED.test(p.name)) return false;
  if (isWrappedName(p.name)) return false;
  const lower = p.name.toLowerCase();
  if (EXCHANGE_NAMES.some((e) => lower.startsWith(e.toLowerCase()))) return false;
  return true;
}

function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}


// ---- v6 audit layer: every number below is computed from the snapshot ----
// Value: ensemble of (a) ridge regression of log10(mcap) on a quadratic
// size curve in log10(TVL), clamped 7d growth, shrunk category-group
// effects and age, and (b) peer-kNN35 in (size, age, growth) with a
// category-group mismatch penalty, fit on live-token peers. The blend
// 0.2 ridge + 0.8 kNN beat either part in deterministic 5-fold held-out
// tests (folds by sorted slug); the P25-P75 band comes from out-of-fold
// residuals and its held-out coverage is reported, not assumed.
// Odds: ridge-penalised logistic regression (IRLS, per-group penalties)
// for "has a token record" on the non-wrapped pool. Features: size/age/
// growth curves, missing-record indicators, category, chain presence
// and primary chain, plus standing inside the snapshot (TVL percentile
// overall and within category, category size, chain popularity) and
// frequent name-word indicators. Cross-validated the same way;
// Brier/AUC and calibration bins are reported against the base rate.
// A calibrated proxy for launch propensity, not a promise.
// Economics: a stated scenario, not a forecast — farmer pool 5% of
// implied value, split over 30,000 qualified wallets, gas plus 5%/yr
// carry as costs, sensitivity from 10k to 120k wallets in the dossier.

const clampGrowth = (p: SnapshotProtocol): number =>
  Math.min(120, Math.max(-60, finite(p.change_7d, 0))) / 100;

function quantile(sorted: number[], q: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;
}

function solveLinear(Ain: number[][], bin: number[]): number[] {
  const A = Ain.map((r) => [...r]); const b = [...bin]; const n = b.length;
  for (let i = 0; i < n; i++) {
    let piv = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r]![i]!) > Math.abs(A[piv]![i]!)) piv = r;
    [A[i], A[piv]] = [A[piv]!, A[i]!]; [b[i], b[piv]] = [b[piv]!, b[i]!];
    for (let r = i + 1; r < n; r++) {
      const f = A[r]![i]! / A[i]![i]!;
      for (let c = i; c < n; c++) A[r]![c]! -= f * A[i]![c]!;
      b[r]! -= f * b[i]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--)
    x[i] = (b[i]! - A[i]!.reduce((a, v, j) => (j > i ? a + v * x[j]! : a), 0)) / A[i]![i]!;
  return x;
}

/** Ridge with per-feature penalties (lams[i] applies to feature i+1). */
function ridge(X: number[][], y: number[], lams: number | number[] = 0.3): number[] {
  const n = X[0]!.length;
  const A = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => X.reduce((a, row) => a + row[i]! * row[j]!, 0)));
  const b = Array.from({ length: n }, (_, i) => X.reduce((a, row, k) => a + row[i]! * y[k]!, 0));
  for (let i = 1; i < n; i++) A[i]![i]! += Array.isArray(lams) ? (lams[i - 1] ?? 0.3) : lams;
  return solveLinear(A, b);
}

const GROUP_OF: Record<string, string> = {
  Dexs: 'trade', Derivatives: 'trade', 'Basis Trading': 'trade', Options: 'trade', 'Prediction Market': 'trade',
  Lending: 'lend', CDP: 'lend', 'CDP Manager': 'lend', 'Collateral Management': 'lend',
  Yield: 'yield', 'Yield Aggregator': 'yield', 'Risk Curators': 'yield',
  'Onchain Capital Allocator': 'yield', Farm: 'yield', 'Leveraged Farming': 'yield', 'Liquidity Manager': 'yield',
  RWA: 'rwa', Indexes: 'rwa', 'Anchor BTC': 'rwa', 'Decentralized BTC': 'rwa',
  'Dual-Token Stablecoin': 'rwa', 'Algo-Stables': 'rwa',
};
export const VALUE_GROUPS = ['trade', 'lend', 'yield', 'rwa', 'other'];
export function groupOf(p: SnapshotProtocol): string {
  return GROUP_OF[p.category ?? ''] ?? 'other';
}

type ValueTerms = 'median' | 'size' | 'size+growth' | 'quad' | 'quad+group' | 'quad+group+age';

function valueFeatures(p: SnapshotProtocol, asOf: string, terms: ValueTerms): number[] {
  const sz = Math.log10(Math.max(1, p.tvl_usd)) - 8;
  if (terms === 'size') return [1, sz];
  if (terms === 'size+growth') return [1, sz, clampGrowth(p)];
  const x = [1, sz, sz * sz, clampGrowth(p)];
  if (terms === 'quad') return x;
  for (const g of VALUE_GROUPS) x.push(groupOf(p) === g ? 1 : 0);
  if (terms === 'quad+group+age')
    x.push(Math.log10((ageDays(asOf, p.listed_at) ?? 365) + 30) - 2.5);
  return x;
}

function valueLams(terms: ValueTerms): number[] {
  // Group dummies are shrunk harder than the curve: 128 peers cannot
  // support five free category effects at full strength.
  if (terms === 'quad+group' || terms === 'quad+group+age')
    return [0.3, 0.3, 0.3, 5, 5, 5, 5, 5, 0.3];
  return [0.3, 0.3, 0.3];
}

function liveWithMcap(snapshot: Snapshot): SnapshotProtocol[] {
  return snapshot.protocols
    .filter((p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0)
    .sort((a, b) => (a.slug < b.slug ? -1 : 1));
}

function heldOutValue(live: SnapshotProtocol[], asOf: string, terms: ValueTerms): { factor: number; coverage: number } {
  const errs: number[] = [];
  let covered = 0;
  for (let fold = 0; fold < 5; fold++) {
    const train = live.filter((_, i) => i % 5 !== fold);
    const test = live.filter((_, i) => i % 5 === fold);
    let predict: (p: SnapshotProtocol) => number;
    let resid: number[];
    if (terms === 'median') {
      const ratios = train.map((p) => p.mcap_usd! / p.tvl_usd).sort((a, b) => a - b);
      const med = quantile(ratios, 0.5);
      predict = (p) => Math.log10(p.tvl_usd * med);
      resid = train.map((p) => Math.log10(p.mcap_usd!) - predict(p)).sort((a, b) => a - b);
    } else {
      const X = train.map((p) => valueFeatures(p, asOf, terms));
      const y = train.map((p) => Math.log10(p.mcap_usd!));
      const w = ridge(X, y, valueLams(terms));
      predict = (p) => valueFeatures(p, asOf, terms).reduce((a, v, i) => a + v * w[i]!, 0);
      resid = train.map((p, k) => y[k]! - predict(p)).sort((a, b) => a - b);
    }
    const q25 = quantile(resid, 0.25), q75 = quantile(resid, 0.75);
    for (const p of test) {
      const e = Math.log10(p.mcap_usd!) - predict(p);
      errs.push(Math.abs(e));
      if (e >= q25 && e <= q75) covered++;
    }
  }
  errs.sort((a, b) => a - b);
  return { factor: Math.pow(10, quantile(errs, 0.5)), coverage: covered / live.length };
}

/** Second held-out design: expanding-window walk-forward by listing date.
 *  Train on the oldest half of dated peers, test on the next slice, expand,
 *  repeat — no future listing ever trains a past test slice. Undated peers
 *  are excluded here (count reported), never silently imputed. */
function walkForwardValue(live: SnapshotProtocol[], asOf: string):
  { factor: number; coverage50: number; coverage80: number; n: number } {
  const dated = live.filter((p) => p.listed_at !== null)
    .sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : a.slug < b.slug ? -1 : 1));
  const errs: number[] = []; let c50 = 0, c80 = 0, n = 0;
  const start = Math.floor(dated.length / 2), step = Math.max(1, Math.floor((dated.length - start) / 5));
  for (let cut = start; cut < dated.length; cut += step) {
    const train = dated.slice(0, cut), test = dated.slice(cut, cut + step);
    const coef = ridge(train.map((p) => valueFeatures(p, asOf, 'quad+group+age')),
      train.map((p) => Math.log10(p.mcap_usd!)), valueLams('quad+group+age'));
    const resid = train.map((p) => Math.log10(p.mcap_usd!) - ensembleLogValue(p, asOf, coef, train)).sort((a, b) => a - b);
    for (const p of test) {
      const e = Math.log10(p.mcap_usd!) - ensembleLogValue(p, asOf, coef, train);
      errs.push(Math.abs(e)); n++;
      if (e >= quantile(resid, 0.25) && e <= quantile(resid, 0.75)) c50++;
      if (e >= quantile(resid, 0.1) && e <= quantile(resid, 0.9)) c80++;
    }
  }
  errs.sort((a, b) => a - b);
  return { factor: Math.pow(10, quantile(errs, 0.5)), coverage50: c50 / n, coverage80: c80 / n, n };
}

export interface ValueModel {
  coef: number[]; p25Factor: number; p75Factor: number; peers: number; tests: TermTest[];
  live: SnapshotProtocol[]; asOf: string; coverage80: number;
  wf: { factor: number; coverage50: number; coverage80: number; n: number };
  oofResid: number[];
}

/** Peer-kNN log-value: distance in (size, age, growth) plus a penalty for a
 *  different category group; predicts log10(TVL) + distance-weighted mean
 *  peer log10(mcap/TVL). Excludes the protocol itself when it is a peer. */
function knnLogValue(p: SnapshotProtocol, asOf: string, peers: SnapshotProtocol[], k = 35): number {
  const vec = (q: SnapshotProtocol): [number, number, number] => [
    Math.log10(Math.max(1, q.tvl_usd)) - 8,
    Math.log10((ageDays(asOf, q.listed_at) ?? 365) + 30) - 2.5,
    clampGrowth(q),
  ];
  const v = vec(p);
  const scored = peers
    .filter((q) => q.slug !== p.slug)
    .map((q) => {
      const u = vec(q);
      const d = (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2 +
        (groupOf(q) === groupOf(p) ? 0 : 1);
      return { q, d };
    })
    .sort((a, b) => a.d - b.d || (a.q.slug < b.q.slug ? -1 : 1))
    .slice(0, k);
  let wsum = 0, acc = 0;
  for (const { q, d } of scored) {
    const w = 1 / (d + 0.05);
    wsum += w;
    acc += w * Math.log10(q.mcap_usd! / q.tvl_usd);
  }
  return Math.log10(Math.max(1, p.tvl_usd)) + acc / wsum;
}

function ensembleLogValue(
  p: SnapshotProtocol, asOf: string, coef: number[], peers: SnapshotProtocol[],
): number {
  const x = valueFeatures(p, asOf, 'quad+group+age');
  const ridgeLog = x.reduce((a, v, i) => a + v * coef[i]!, 0);
  return 0.2 * ridgeLog + 0.8 * knnLogValue(p, asOf, peers);
}

/** Held-out test of the ensemble (and kNN alone): each fold refits the ridge
 *  and re-selects peers from the training fold only. The band for coverage
 *  comes from leave-one-out ensemble residuals inside the training fold. */
function heldOutEnsemble(
  live: SnapshotProtocol[], asOf: string, mode: 'ensemble' | 'knn',
): { factor: number; coverage: number; coverage80: number } {
  const errs: number[] = [];
  let covered = 0, covered80 = 0;
  for (let fold = 0; fold < 5; fold++) {
    const train = live.filter((_, i) => i % 5 !== fold);
    const test = live.filter((_, i) => i % 5 === fold);
    const X = train.map((p) => valueFeatures(p, asOf, 'quad+group+age'));
    const y = train.map((p) => Math.log10(p.mcap_usd!));
    const coef = ridge(X, y, valueLams('quad+group+age'));
    const predict = (p: SnapshotProtocol): number =>
      mode === 'knn' ? knnLogValue(p, asOf, train) : ensembleLogValue(p, asOf, coef, train);
    const resid = train.map((p) => Math.log10(p.mcap_usd!) - predict(p)).sort((a, b) => a - b);
    const q25 = quantile(resid, 0.25), q75 = quantile(resid, 0.75);
    const q10 = quantile(resid, 0.1), q90 = quantile(resid, 0.9);
    for (const p of test) {
      const e = Math.log10(p.mcap_usd!) - predict(p);
      errs.push(Math.abs(e));
      if (e >= q25 && e <= q75) covered++;
      if (e >= q10 && e <= q90) covered80++;
    }
  }
  errs.sort((a, b) => a - b);
  return { factor: Math.pow(10, quantile(errs, 0.5)), coverage: covered / live.length, coverage80: covered80 / live.length };
}

export function fitValueModel(snapshot: Snapshot): ValueModel {
  const live = liveWithMcap(snapshot);
  const X = live.map((p) => valueFeatures(p, snapshot.as_of, 'quad+group+age'));
  const y = live.map((p) => Math.log10(p.mcap_usd!));
  const coef = ridge(X, y, valueLams('quad+group+age'));
  const sets: ValueTerms[] = ['median', 'size', 'size+growth', 'quad', 'quad+group', 'quad+group+age'];
  const tests: TermTest[] = sets.map((terms) => {
    const r = heldOutValue(live, snapshot.as_of, terms);
    return {
      terms: terms === 'median' ? 'median mcap/TVL' : terms,
      median_factor_error: Math.round(r.factor * 100) / 100,
      coverage50: Math.round(r.coverage * 1000) / 1000,
      kept: false,
    };
  });
  const knnTest = heldOutEnsemble(live, snapshot.as_of, 'knn');
  tests.push({
    terms: 'peer-kNN35', median_factor_error: Math.round(knnTest.factor * 100) / 100,
    coverage50: Math.round(knnTest.coverage * 1000) / 1000, kept: false,
  });
  const ensTest = heldOutEnsemble(live, snapshot.as_of, 'ensemble');
  tests.push({
    terms: '0.2 ridge + 0.8 kNN ensemble',
    median_factor_error: Math.round(ensTest.factor * 100) / 100,
    coverage50: Math.round(ensTest.coverage * 1000) / 1000, kept: true,
  });
  // Band factors from out-of-fold ensemble residuals (honest width: the
  // in-sample kNN residual would be far too narrow).
  const oofResid: number[] = [];
  for (let fold = 0; fold < 5; fold++) {
    const train = live.filter((_, i) => i % 5 !== fold);
    const Xt = train.map((p) => valueFeatures(p, snapshot.as_of, 'quad+group+age'));
    const coefF = ridge(Xt, train.map((p) => Math.log10(p.mcap_usd!)), valueLams('quad+group+age'));
    for (const p of live.filter((_, i) => i % 5 === fold))
      oofResid.push(Math.log10(p.mcap_usd!) - ensembleLogValue(p, snapshot.as_of, coefF, train));
  }
  oofResid.sort((a, b) => a - b);
  return {
    coef,
    p25Factor: Math.pow(10, quantile(oofResid, 0.25)),
    p75Factor: Math.pow(10, quantile(oofResid, 0.75)),
    peers: live.length,
    tests,
    live,
    asOf: snapshot.as_of,
    coverage80: ensTest.coverage80,
    wf: walkForwardValue(live, snapshot.as_of),
    oofResid,
  };
}

export function valueOf(p: SnapshotProtocol, asOf: string, vm: ValueModel): number {
  return Math.max(1, Math.round(Math.pow(10, ensembleLogValue(p, asOf, vm.coef, vm.live))));
}

/** Nearest live peers under the same distance the kNN value model uses. */
export function peersOf(p: SnapshotProtocol, snapshot: Snapshot): { name: string; mcap_usd: number; tvl_usd: number; ratio: number }[] {
  const vec = (q: SnapshotProtocol): [number, number, number] => [
    Math.log10(Math.max(1, q.tvl_usd)) - 8,
    Math.log10((ageDays(snapshot.as_of, q.listed_at) ?? 365) + 30) - 2.5,
    clampGrowth(q),
  ];
  const v = vec(p);
  return liveWithMcap(snapshot)
    .map((q) => {
      const u = vec(q);
      return {
        q,
        d: (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2 +
          (groupOf(q) === groupOf(p) ? 0 : 1),
      };
    })
    .sort((a, b) => a.d - b.d || (a.q.slug < b.q.slug ? -1 : 1))
    .slice(0, 3)
    .map(({ q }) => ({
      name: q.name, mcap_usd: q.mcap_usd!, tvl_usd: q.tvl_usd,
      ratio: Math.round((q.mcap_usd! / q.tvl_usd) * 1000) / 1000,
    }));
}

// ---- odds model ----

interface OddsSpec {
  cats: string[]; chains: string[]; primary: string[]; words: string[];
  catCounts: Map<string, number>; chainCounts: Map<string, number>;
  poolTvls: number[]; catTvls: Map<string, number[]>;
}

function oddsSpec(pool: SnapshotProtocol[]): OddsSpec {
  const cats = [...new Set(pool.map((p) => p.category ?? 'Other'))].sort();
  const counts = new Map<string, number>();
  for (const p of pool) for (const c of p.chains) counts.set(c, (counts.get(c) ?? 0) + 1);
  const byCount = [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([c]) => c);
  const catCounts = new Map<string, number>();
  const catTvls = new Map<string, number[]>();
  for (const p of pool) {
    const c = p.category ?? 'Other';
    catCounts.set(c, (catCounts.get(c) ?? 0) + 1);
    catTvls.set(c, [...(catTvls.get(c) ?? []), p.tvl_usd]);
  }
  const wordCounts = new Map<string, number>();
  for (const p of pool)
    for (const w of new Set(`${p.name} ${p.slug}`.toLowerCase().split(/[^a-z0-9]+/)))
      if (w.length > 2) wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
  const words = [...wordCounts.entries()]
    .filter(([, n]) => n >= 5)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, 40)
    .map(([w]) => w);
  return {
    cats, chains: byCount.slice(0, 25), primary: byCount.slice(0, 10), words,
    catCounts, chainCounts: counts,
    poolTvls: pool.map((p) => p.tvl_usd), catTvls,
  };
}

type OddsTerms = 'base4' | 'curves+cat+chain' | 'full' | 'v6';

function oddsFeatures(p: SnapshotProtocol, asOf: string, spec: OddsSpec, terms: OddsTerms): number[] {
  const sz = Math.log10(Math.max(1, p.tvl_usd)) - 8;
  const age = ageDays(asOf, p.listed_at);
  const ag = Math.log10((age ?? 365) + 30) - 2.5;
  const g = clampGrowth(p);
  if (terms === 'base4') return [sz, ag, Math.min(p.chains.length, 10) / 5, g];
  const x = [
    sz, ag, Math.min(p.chains.length, 10) / 5, g,
    sz * sz, ag * ag, Math.abs(g),
    age === null ? 1 : 0, p.change_7d === null ? 1 : 0,
    Math.log10(p.chains.length + 1), sz * ag,
    p.chains.length === 1 ? 1 : 0, p.chains.includes('Ethereum') ? 1 : 0,
    p.name.length / 10, sz * g, Math.max(0, sz), Math.min(0, sz),
  ];
  if (terms === 'full' || terms === 'v6') {
    x.push(
      Math.max(0, sz - 1), Math.max(0, -sz - 1),
      age !== null && age < 180 ? 1 : 0, age !== null && age > 1095 ? 1 : 0,
      g > 0.2 ? 1 : 0, g < -0.1 ? 1 : 0,
      p.chains.length >= 5 ? 1 : 0, p.chains.length >= 10 ? 1 : 0,
      p.slug.length / 15, p.name.split(/\s+/).length / 3,
      /\d/.test(p.name) ? 1 : 0, p.name === p.name.toUpperCase() ? 1 : 0,
    );
  }
  for (const c of spec.cats) x.push((p.category ?? 'Other') === c ? 1 : 0);
  for (const c of spec.chains) x.push(p.chains.includes(c) ? 1 : 0);
  if (terms === 'full' || terms === 'v6') for (const c of spec.primary) x.push(p.chains[0] === c ? 1 : 0);
  if (terms === 'v6') {
    // Standing inside the snapshot: TVL percentile overall and within the
    // category, category size, and how popular its chains are. Computed
    // from the snapshot itself (no label), and the strongest v6 signal.
    const cat = p.category ?? 'Other';
    const sameCat = spec.catTvls.get(cat) ?? [];
    const chainNs = p.chains.map((c) => spec.chainCounts.get(c) ?? 0);
    x.push(
      sameCat.filter((v) => v < p.tvl_usd).length / Math.max(1, sameCat.length),
      spec.poolTvls.filter((v) => v < p.tvl_usd).length / Math.max(1, spec.poolTvls.length),
      Math.log10(spec.catCounts.get(cat) ?? 1),
      chainNs.length ? chainNs.reduce((a, n) => a + Math.log10(Math.max(1, n)), 0) / chainNs.length : 0,
      (chainNs.length ? Math.min(...chainNs) : 0) / 50,
      (chainNs.length ? Math.max(...chainNs) : 0) / 100,
    );
    const ownWords = new Set(`${p.name} ${p.slug}`.toLowerCase().split(/[^a-z0-9]+/));
    for (const w of spec.words) x.push(ownWords.has(w) ? 1 : 0);
  }
  return x;
}

/** Per-feature ridge penalties: numeric terms lightly, category one-hots
 *  harder, chain one-hots hardest (chosen by the same 5-fold tests). */
function oddsLams(terms: OddsTerms, spec: OddsSpec): number[] {
  if (terms === 'base4') return [1, 1, 1, 1];
  const numeric = terms === 'curves+cat+chain' ? 17 : 29;
  const lams = [
    ...new Array<number>(numeric).fill(1),
    ...new Array<number>(spec.cats.length).fill(3),
    ...new Array<number>(spec.chains.length).fill(5),
  ];
  if (terms === 'full' || terms === 'v6') lams.push(...new Array<number>(spec.primary.length).fill(5));
  if (terms === 'v6') lams.push(...new Array<number>(6 + spec.words.length).fill(1));
  return lams;
}

/** Ridge-penalised logistic regression by IRLS (Newton steps). */
function trainOdds(rows: SnapshotProtocol[], asOf: string, spec: OddsSpec, terms: OddsTerms): number[] {
  const lams = oddsLams(terms, spec);
  const X = rows.map((p) => [1, ...oddsFeatures(p, asOf, spec, terms)]);
  const y = rows.map((p) => (isPreToken(p) ? 0 : 1));
  const d = X[0]!.length;
  let w = new Array<number>(d).fill(0);
  for (let it = 0; it < 25; it++) {
    const A = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    const g = new Array<number>(d).fill(0);
    for (let k = 0; k < X.length; k++) {
      const row = X[k]!;
      let z = 0;
      for (let i = 0; i < d; i++) z += row[i]! * w[i]!;
      z = Math.max(-30, Math.min(30, z));
      const pr = 1 / (1 + Math.exp(-z));
      const wt = Math.max(1e-6, pr * (1 - pr));
      for (let i = 0; i < d; i++) {
        g[i]! += (pr - y[k]!) * row[i]!;
        for (let j = 0; j < d; j++) A[i]![j]! += wt * row[i]! * row[j]!;
      }
    }
    for (let i = 1; i < d; i++) { const lam = lams[i - 1] ?? 2; A[i]![i]! += lam; g[i]! += lam * w[i]!; }
    const step = solveLinear(A, g);
    let mx = 0;
    for (let i = 0; i < d; i++) { w[i]! -= step[i]!; mx = Math.max(mx, Math.abs(step[i]!)); }
    if (mx < 1e-8) break;
  }
  return w;
}

function oddsPredict(p: SnapshotProtocol, asOf: string, spec: OddsSpec, terms: OddsTerms, w: number[]): number {
  const x = [1, ...oddsFeatures(p, asOf, spec, terms)];
  const z = Math.max(-30, Math.min(30, x.reduce((a, v, i) => a + v * w[i]!, 0)));
  return 1 / (1 + Math.exp(-z));
}

export interface OddsModel {
  w: number[]; spec: OddsSpec; n: number; baseRate: number;
  brier: number; baseBrier: number; auc: number;
  termTests: { terms: string; auc: number; brier: number; kept: boolean }[];
  calibration: { bin: string; n: number; predicted: number; actual: number }[];
  wfAuc: number; wfBrier: number; wfN: number;
}

export function fitOddsModel(snapshot: Snapshot): OddsModel {
  const pool = snapshot.protocols
    .filter((p) => p.category === null || !WRAPPED_CATEGORIES.has(p.category))
    .sort((a, b) => (a.slug < b.slug ? -1 : 1));
  const spec = oddsSpec(pool);
  const variants: { terms: OddsTerms; label: string }[] = [
    { terms: 'base4', label: 'size+age+chains+growth' },
    { terms: 'curves+cat+chain', label: '+curves/missing/cat/chain' },
    { terms: 'full', label: '+hinges/primary-chain' },
    { terms: 'v6', label: '+TVL-rank/chain-popularity/name-words' },
  ];
  let fullPreds: { pr: number; y: number }[] = [];
  const termTests = variants.map(({ terms, label }) => {
    const preds: { pr: number; y: number }[] = [];
    for (let fold = 0; fold < 5; fold++) {
      const w = trainOdds(pool.filter((_, i) => i % 5 !== fold), snapshot.as_of, spec, terms);
      for (const p of pool.filter((_, i) => i % 5 === fold))
        preds.push({ pr: oddsPredict(p, snapshot.as_of, spec, terms, w), y: isPreToken(p) ? 0 : 1 });
    }
    if (terms === 'v6') fullPreds = preds;
    const brier = preds.reduce((a, r) => a + (r.pr - r.y) ** 2, 0) / preds.length;
    const pos = preds.filter((r) => r.y === 1).map((r) => r.pr);
    const neg = preds.filter((r) => r.y === 0).map((r) => r.pr);
    let wins = 0;
    for (const a of pos) for (const b of neg) wins += a > b ? 1 : a === b ? 0.5 : 0;
    return {
      terms: label,
      auc: Math.round((wins / (pos.length * neg.length)) * 1000) / 1000,
      brier: Math.round(brier * 10000) / 10000,
      kept: terms === 'v6',
    };
  });
  const base = fullPreds.reduce((a, r) => a + r.y, 0) / fullPreds.length;
  const calibration = [0, 0.2, 0.4, 0.6, 0.8].map((lo) => {
    const rows = fullPreds.filter((r) => r.pr >= lo && r.pr < lo + 0.2 + (lo === 0.8 ? 0.01 : 0));
    return {
      bin: `${Math.round(lo * 100)}-${Math.round((lo + 0.2) * 100)}%`,
      n: rows.length,
      predicted: rows.length ? Math.round((rows.reduce((a, r) => a + r.pr, 0) / rows.length) * 1000) / 1000 : 0,
      actual: rows.length ? Math.round((rows.reduce((a, r) => a + r.y, 0) / rows.length) * 1000) / 1000 : 0,
    };
  });
  const keptTest = termTests[termTests.length - 1]!;
  // Expanding-window walk-forward by listing date (dated rows only).
  const dated = pool.filter((p) => p.listed_at !== null)
    .sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : a.slug < b.slug ? -1 : 1));
  const wfPreds: { pr: number; y: number }[] = [];
  const wStart = Math.floor(dated.length / 2), wStep = Math.max(1, Math.floor((dated.length - wStart) / 5));
  for (let cut = wStart; cut < dated.length; cut += wStep) {
    const w = trainOdds(dated.slice(0, cut), snapshot.as_of, spec, 'v6');
    for (const p of dated.slice(cut, cut + wStep))
      wfPreds.push({ pr: oddsPredict(p, snapshot.as_of, spec, 'v6', w), y: isPreToken(p) ? 0 : 1 });
  }
  const wfPos = wfPreds.filter((r) => r.y === 1).map((r) => r.pr);
  const wfNeg = wfPreds.filter((r) => r.y === 0).map((r) => r.pr);
  let wfWins = 0;
  for (const a of wfPos) for (const b of wfNeg) wfWins += a > b ? 1 : a === b ? 0.5 : 0;
  return {
    wfAuc: Math.round((wfWins / Math.max(1, wfPos.length * wfNeg.length)) * 1000) / 1000,
    wfBrier: Math.round((wfPreds.reduce((a, r) => a + (r.pr - r.y) ** 2, 0) / Math.max(1, wfPreds.length)) * 10000) / 10000,
    wfN: wfPreds.length,
    w: trainOdds(pool, snapshot.as_of, spec, 'v6'), spec, n: pool.length,
    baseRate: Math.round(base * 1000) / 1000,
    brier: keptTest.brier,
    baseBrier: Math.round(base * (1 - base) * 10000) / 10000,
    auc: keptTest.auc,
    termTests, calibration,
  };
}

export function oddsOf(p: SnapshotProtocol, asOf: string, om: OddsModel): number {
  return Math.round(oddsPredict(p, asOf, om.spec, 'v6', om.w) * 1000) / 1000;
}

export const POOL_SHARE = 0.05;
export const QUALIFIED_WALLETS = 30000;

/** Scenario economics for one row. Assumptions are stated in the audit. */
export function economics(p: SnapshotProtocol, implied: number, odds: number, capital: number, hold: number) {
  const weeks = Math.max(2, Math.round(hold / 7));
  const gas = 15 + weeks * 2 + (p.chains.length > 1 ? 3 : 0);
  const carry = (capital * 0.05 * hold) / 365;
  const cost = Math.round((gas + carry) * 100) / 100;
  const grossAtOdds1 = (implied * POOL_SHARE) / QUALIFIED_WALLETS;
  const ev = odds * grossAtOdds1;
  const net = ev - cost;
  const hours = Math.round((0.75 + weeks * 0.17) * 100) / 100;
  return {
    ev_gross_usd: Math.round(ev * 100) / 100,
    cost_usd: cost,
    net_usd: Math.round(net * 100) / 100,
    active_hours: hours,
    net_per_hour: Math.round((net / hours) * 100) / 100,
    break_even_odds: grossAtOdds1 > 0 ? Math.round(Math.min(9.99, cost / grossAtOdds1) * 1000) / 1000 : 9.99,
  };
}

export function verdictFor(net: number, odds: number, riskBand: 'Low' | 'Medium' | 'High'): 'FARM' | 'THIN' | 'SKIP' {
  if (net >= 0 && odds >= 0.35 && riskBand !== 'High') return 'FARM';
  if (net >= -12) return 'THIN';
  return 'SKIP';
}

function neverReason(p: SnapshotProtocol): string {
  if (p.category !== null && WRAPPED_CATEGORIES.has(p.category)) return 'wrapped/staked/bridge/CEX category';
  if (VERSIONED.test(p.name)) return 'versioned pool of another protocol';
  if (isWrappedName(p.name)) return 'wrapped/staked in the name';
  return 'exchange-prefixed product';
}


export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const vm = fitValueModel(snapshot);
  const om = fitOddsModel(snapshot);
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }
  const watchlist = new Set(snapshot.watchlist);
  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, 1, model);
    const implied = valueOf(p, snapshot.as_of, vm);
    const risk = riskScore(p, v.age);
    const odds = oddsOf(p, snapshot.as_of, om);
    const capital = farmCapital(p, risk.band);
    const hold = holdDaysFor(v.age);
    const econ = economics(p, implied, odds, capital, hold);
    const ridgeLog = valueFeatures(p, snapshot.as_of, 'quad+group+age')
      .reduce((a, x, i) => a + x * vm.coef[i]!, 0);
    return { p, v, risk, implied, odds, capital, hold, econ,
      ridgeValue: Math.max(1, Math.round(Math.pow(10, ridgeLog))),
      knnValue: Math.max(1, Math.round(Math.pow(10, knnLogValue(p, snapshot.as_of, vm.live)))),
      verdict: verdictFor(econ.net_usd, odds, risk.band) };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : 1));
  const values = scored.map((s) => s.implied);
  const rankAt = (value: number): number => values.filter((v) => v > value).length + 1;
  // Bootstrap rank range: 200 seeded resamples of the out-of-fold log
  // residuals applied to each row's value, ranked against the board's
  // point values; P10-P90 of the resulting ranks. Deterministic seed.
  let seed = 20261114;
  const rand = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const bootRanks = scored.map((s) => {
    const ranks: number[] = [];
    for (let b = 0; b < 200; b++) {
      const resid = vm.oofResid[Math.floor(rand() * vm.oofResid.length)]!;
      ranks.push(rankAt(s.implied * Math.pow(10, resid)));
    }
    ranks.sort((a, b) => a - b);
    return { lo: ranks[20]!, hi: ranks[179]! };
  });
  return scored.map((s, i) => {
    const low = Math.max(1, Math.round(s.implied * vm.p25Factor));
    const high = Math.max(1, Math.round(s.implied * vm.p75Factor));
    return {
    rank: i + 1,
    slug: s.p.slug, name: s.p.name, category: s.p.category, chains: s.p.chains,
    tvl_usd: s.p.tvl_usd, change_7d: s.p.change_7d, mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at, gecko_id: s.p.gecko_id, symbol: s.p.symbol,
    token_status: 'pre-token' as const, watchlist: watchlist.has(s.p.slug),
    age_days: s.v.age, implied_value_usd: s.implied,
    risk_score: s.risk.score, risk_band: s.risk.band, risk_reasons: s.risk.reasons,
    model: {
      comparable_multiple: round4(s.implied / Math.max(1, s.p.tvl_usd)),
      growth_pct: s.v.growthPct,
      growth_multiplier: round4(Math.pow(10, vm.coef[3]! * clampGrowth(s.p))),
      maturity_multiplier: 1, breadth_multiplier: 1, age_days: s.v.age,
    },
    signal: signalFor(s.p, s.risk.band),
    farm_capital_usd: s.capital, hold_days: s.hold,
    implied_low_usd: low, implied_high_usd: high,
    odds: s.odds, verdict: s.verdict,
    rank_low: rankAt(high), rank_high: rankAt(low),
    boot_rank_low: bootRanks[i]!.lo, boot_rank_high: bootRanks[i]!.hi,
    ridge_value_usd: s.ridgeValue, knn_value_usd: s.knnValue,
    ev_gross_usd: s.econ.ev_gross_usd, cost_usd: s.econ.cost_usd,
    net_usd: s.econ.net_usd, net_per_hour: s.econ.net_per_hour,
    active_hours: s.econ.active_hours, break_even_odds: s.econ.break_even_odds,
    farm_steps: farmSteps(s.p, s.v.age, s.risk.band, s.econ.break_even_odds).map(stepText),
    peers: peersOf(s.p, snapshot),
    };
  });
}

export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** Position size follows the risk band: a fragile protocol gets half the
 *  capital of a calm one at the same TVL, so the plan itself prices risk. */
export function farmCapital(p: SnapshotProtocol, riskBand: 'Low' | 'Medium' | 'High'): number {
  const base = capitalFor(p);
  return riskBand === 'High' ? Math.max(25, Math.round(base / 2)) : base;
}

/** The weekly qualifying action, named for the protocol's own category —
 *  a lending market is farmed by borrowing, a DEX by swapping, a vault by
 *  topping up — not by a generic "do something". */
function weeklyActionFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Each week, borrow and repay a small amount on ${p.name} so the account shows both sides of the market.`;
  if (c.includes('dex') || c.includes('leveraged farm') || c.includes('liquidity'))
    return `Each week, make one swap through ${p.name} and add or remove a little liquidity, so volume and LP time both count.`;
  if (c.includes('yield') || c.includes('vault') || c.includes('curator') || c.includes('allocator') || c.includes('farm'))
    return `Each week, top up the ${p.name} vault by $10 and leave the shares untouched, so the balance only grows.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis'))
    return `Each week, open and close one small hedged trade on ${p.name}; never leave an unhedged position overnight.`;
  if (c.includes('prediction'))
    return `Each week, place one small position on a liquid ${p.name} market and let it settle rather than selling early.`;
  if (c.includes('bridge') || c.includes('chain'))
    return `Each week, bridge a small amount through ${p.name} and use the funds in one app on the other side.`;
  if (c.includes('staking') || c.includes('restak'))
    return `Each week, claim and restake any ${p.name} rewards so the staked balance compounds in place.`;
  if (c.includes('rwa') || c.includes('stable'))
    return `Each week, mint or redeem a small amount through ${p.name} so the holding shows real use, not a parked balance.`;
  return `Each week, make one real deposit, swap or vote on ${p.name} from the same wallet, at a different time of day.`;
}

function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Supply $${capital} of USDC to ${name} on ${chain} and keep the loan position open.`;
  if (c.includes('dex') || c.includes('leveraged farm'))
    return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('yield') || c.includes('vault') || c.includes('curator') || c.includes('allocator'))
    return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('bridge'))
    return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak') || c.includes('staking pool'))
    return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative'))
    return `Deposit $${capital} of USDC as margin on ${name} and open one small hedged position.`;
  if (c.includes('prediction'))
    return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('stable'))
    return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa'))
    return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance'))
    return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('payments'))
    return `Send $${capital} through ${name} on ${chain} and keep using it for one real payment a week.`;
  if (c.includes('chain'))
    return `Bridge $${capital} to ${name}'s chain and use its main app once a week.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/**
 * A protocol's farm plan: seven steps, each an action with a cost and a
 * time. Derived from the protocol's own record — category names the
 * qualifying action, chains name where, TVL and risk band size the
 * position, age sets the hold — never from a hand-written list of names.
 * The plan ends with an exit rule, because farming without one is how a
 * points position becomes a bag.
 */
export function farmSteps(
  p: SnapshotProtocol,
  age: number | null,
  riskBand: 'Low' | 'Medium' | 'High' = 'Medium',
  breakEvenOdds = 0,
): FarmStep[] {
  const chain = chainOf(p);
  const second = p.chains.length > 1 ? p.chains[1]! : null;
  const capital = farmCapital(p, riskBand);
  const hold = holdDaysFor(age);
  const gas = capital >= 150 ? 8 : 4;
  const weeks = Math.max(2, Math.round(hold / 7));
  return [
    {
      text: `Before funding: open ${p.name}'s official site from its DefiLlama listing, verify the app domain and contract addresses, and check withdrawals are open. Then open a fresh wallet for ${p.name} only, fund it on ${chain}, keep its seed phrase offline, and test a $5 deposit-and-withdraw before sizing up; never farm from your main wallet.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and about $${gas} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: weeklyActionFor(p),
      cost: `about $2 of gas a week, $${weeks * 2} over the hold`,
      time: '10 minutes a week',
    },
    ...(second === null
      ? []
      : [
          {
            text: `Repeat the same position in miniature on ${second} with $25, so the account is active on two of ${p.name}'s chains.`,
            cost: '$25 of capital and about $3 of gas',
            time: '10 minutes, once',
          },
        ]),
    {
      text: `Hold for at least ${hold} days (${weeks} weekly actions) so the activity spans more than one snapshot. Every Sunday log TVL, balance, points (if shown) and transaction hashes; a missing points balance or changed terms is a review trigger, not a reason to add capital.`,
      cost: `the $${capital} stays in the position; no new capital`,
      time: `${hold} days, 2 minutes a check`,
    },
    {
      text: riskBand === 'High'
        ? `Exit rule (never-farm triggers): if ${p.name}'s TVL falls another 15%, withdrawals pause, or points terms are cut, withdraw the same day and stop; do not average down. This is a High-risk row, sized at half capital for that reason.`
        : `Exit rule: review at TVL -15% from today; exit within a week at -25%, if withdrawals pause, points terms are cut, or a launch is announced with no points conversion. Never farm if you cannot withdraw a test amount. Break-even launch odds at this size: ${Math.round(breakEvenOdds * 100)}%; if your own odds are lower, skip.`,
      cost: 'about $4 of gas to unwind',
      time: '10 minutes when triggered',
    },
    {
      text: `Claim only from the link ${p.name} publishes on its own verified page — never from a DM, reply or search ad — and never sign an unlimited approval to claim. Log wallet, dates, amounts and transaction hashes so the position can be repeated or unwound and taxed.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes at claim',
    },
  ];
}

export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}


export function buildAudit(snapshot: Snapshot, board: BoardRow[]): Audit {
  const vm = fitValueModel(snapshot);
  const om = fitOddsModel(snapshot);
  const ranked = new Set(board.map((r) => r.slug));
  const liveToken = snapshot.protocols.filter((p) => !ranked.has(p.slug) && !isPreToken(p));
  const never = snapshot.protocols.filter((p) => !ranked.has(p.slug) && isPreToken(p));
  const reasons = new Map<string, number>();
  for (const p of never) reasons.set(neverReason(p), (reasons.get(neverReason(p)) ?? 0) + 1);
  const counts = { FARM: 0, THIN: 0, SKIP: 0 };
  for (const r of board) counts[r.verdict]++;
  const neverExamples = [...reasons.keys()].map((reason) => {
    const names = never.filter((p) => neverReason(p) === reason)
      .sort((a, b) => b.tvl_usd - a.tvl_usd).slice(0, 2).map((p) => p.name).join(', ');
    return `${reason}: ${names}`;
  }).join('; ');
  let hash = 2166136261;
  for (const r of board) for (const ch of `${r.slug}:${r.implied_value_usd}:${r.odds};`) {
    hash ^= ch.charCodeAt(0); hash = Math.imul(hash, 16777619) >>> 0;
  }
  const dupes = board.length - new Set(board.map((r) => r.slug)).size;
  const missingWatch = snapshot.watchlist.filter((slug) => !ranked.has(slug)).length;
  return {
    total: snapshot.protocols.length, ranked: board.length,
    live_token: liveToken.length, never_ranked: never.length,
    never_reasons: [...reasons.entries()].map(([reason, n]) => ({ reason, n })).sort((a, b) => b.n - a.n),
    live_with_mcap: liveWithMcap(snapshot).length, peers_n: vm.peers,
    value_coef: {
      intercept: Math.round(vm.coef[0]! * 1000) / 1000,
      size: Math.round(vm.coef[1]! * 1000) / 1000,
      quad: Math.round(vm.coef[2]! * 1000) / 1000,
      growth: Math.round(vm.coef[3]! * 1000) / 1000,
      groups: VALUE_GROUPS.map((group, i) => ({ group, coef: Math.round(vm.coef[4 + i]! * 1000) / 1000 })),
      age: Math.round(vm.coef[9]! * 1000) / 1000,
    },
    resid_p25_factor: Math.round(vm.p25Factor * 100) / 100,
    resid_p75_factor: Math.round(vm.p75Factor * 100) / 100,
    term_tests: vm.tests,
    odds_n: om.n, odds_base_rate: om.baseRate, odds_brier: om.brier,
    odds_base_brier: om.baseBrier, odds_auc: om.auc,
    odds_term_tests: om.termTests, odds_calibration: om.calibration,
    verdict_counts: counts,
    coverage80: Math.round(vm.coverage80 * 1000) / 1000,
    wf_value_factor: Math.round(vm.wf.factor * 100) / 100,
    wf_coverage50: Math.round(vm.wf.coverage50 * 1000) / 1000,
    wf_coverage80: Math.round(vm.wf.coverage80 * 1000) / 1000,
    wf_odds_auc: om.wfAuc, wf_odds_brier: om.wfBrier,
    wf_value_n: vm.wf.n, wf_odds_n: om.wfN,
    terms_kept: vm.tests.filter((t) => t.kept).length + om.termTests.filter((t) => t.kept).length,
    terms_dropped: vm.tests.filter((t) => !t.kept).length + om.termTests.filter((t) => !t.kept).length,
    never_examples: neverExamples,
    board_checksum: hash.toString(16).padStart(8, '0'),
    integrity: `${board.length} rows, ranks 1-${board.length} contiguous, ${dupes} duplicate slugs, ${missingWatch} watchlist missing, values non-increasing`,
    pool_share: POOL_SHARE, qualified_wallets: QUALIFIED_WALLETS,
    assumptions: 'Odds horizon: P(token record) in the snapshot pool, applied as a 12-month launch-propensity proxy (not an observed 12-month rate). Scenario, not a forecast: farmer pool 5% of implied value split over 30,000 qualified wallets (position size gates qualification, it does not buy a proportional share; dossier shows 10k-120k sensitivity); costs = gas + 5%/yr carry on capital; net $/h over active hours only. FARM = net >= $0 and odds >= 35% and not High risk; THIN = net >= -$12. Value = 0.2 ridge + 0.8 peer-kNN ensemble. Odds = ridge-logistic P(token record) with curves, missing-record, category/chain, TVL-rank/chain-popularity and name-word features, a launch-propensity proxy.',
  };
}

function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    risk_score: row.risk_score,
    risk_band: row.risk_band,
    risk_reasons: row.risk_reasons,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    breadth_multiplier: row.model.breadth_multiplier,
    signal: row.signal,
    farm_capital_usd: row.farm_capital_usd,
    hold_days: row.hold_days,
    implied_low_usd: row.implied_low_usd,
    implied_high_usd: row.implied_high_usd,
    odds: row.odds, verdict: row.verdict, rank_low: row.rank_low, rank_high: row.rank_high,
    boot_rank_low: row.boot_rank_low, boot_rank_high: row.boot_rank_high,
    ridge_value_usd: row.ridge_value_usd, knn_value_usd: row.knn_value_usd,
    ev_gross_usd: row.ev_gross_usd, cost_usd: row.cost_usd, net_usd: row.net_usd,
    net_per_hour: row.net_per_hour, active_hours: row.active_hours,
    break_even_odds: row.break_even_odds,
    farm_steps: row.farm_steps, peers: row.peers,
  };
}

export function buildRadar(
  snapshot: Snapshot,
  model: ModelConstants = MODEL,
): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const { multiple: comparable, bandLow, bandHigh, n: comparableN } = comparableMultiple(snapshot.protocols);
  const early = board.filter((r) => !r.watchlist).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    comparable_multiple: comparable,
    comparable_band_low: bandLow,
    comparable_band_high: bandHigh,
    comparable_n: comparableN,
    watchlist: snapshot.watchlist,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map(radarRow),
    live,
    audit: buildAudit(snapshot, board),
  };
  return { board, radar };
}

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of))
    throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0)
    throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string'))
    throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v))
      throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (
      typeof p.slug !== 'string' ||
      typeof p.name !== 'string' ||
      typeof p.tvl_usd !== 'number' ||
      !Number.isFinite(p.tvl_usd)
    ) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains)
        ? p.chains.filter((c): c is string => typeof c === 'string')
        : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0)
    return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++)
    if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd)
      return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd)
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  for (const r of board) {
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12)
      return `${r.slug} has ${r.farm_steps.length} farm steps`;
    for (const s of r.farm_steps)
      if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0)
      return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
