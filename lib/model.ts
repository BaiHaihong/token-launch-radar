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

export const MODEL_VERSION = 'radar-3-comparables';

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
  farm_steps: string[];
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
  farm_steps: string[];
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

export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const { multiple: comparable, bandLow, bandHigh } = comparableMultiple(snapshot.protocols);
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug on it, whatever else follows.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other rankable pre-token protocol, not just the
  // biggest ones — the radar exists to find launches early, below the floor.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }
  const watchlist = new Set(snapshot.watchlist);
  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, comparable, model);
    const risk = riskScore(p, v.age);
    return { p, v, risk };
  });
  scored.sort(
    (a, b) => b.v.implied - a.v.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0),
  );
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    watchlist: watchlist.has(s.p.slug),
    age_days: s.v.age,
    implied_value_usd: s.v.implied,
    risk_score: s.risk.score,
    risk_band: s.risk.band,
    risk_reasons: s.risk.reasons,
    model: {
      comparable_multiple: round4(comparable),
      growth_pct: s.v.growthPct,
      growth_multiplier: round4(s.v.growthMult),
      maturity_multiplier: round4(s.v.maturityMult),
      breadth_multiplier: round4(s.v.breadthMult),
      age_days: s.v.age,
    },
    signal: signalFor(s.p, s.risk.band),
    farm_capital_usd: farmCapital(s.p, s.risk.band),
    hold_days: holdDaysFor(s.v.age),
    implied_low_usd: Math.max(1, Math.round((s.v.implied * bandLow) / comparable)),
    implied_high_usd: Math.max(1, Math.round((s.v.implied * bandHigh) / comparable)),
    farm_steps: farmSteps(s.p, s.v.age, s.risk.band).map(stepText),
  }));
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
): FarmStep[] {
  const chain = chainOf(p);
  const second = p.chains.length > 1 ? p.chains[1]! : null;
  const capital = farmCapital(p, riskBand);
  const hold = holdDaysFor(age);
  const gas = capital >= 150 ? 8 : 4;
  const weeks = Math.max(2, Math.round(hold / 7));
  return [
    {
      text: `Open a fresh wallet for ${p.name} only, fund it on ${chain}, and keep its seed phrase offline; never farm from your main wallet.`,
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
      text: `Hold for at least ${hold} days (${weeks} weekly actions) so the activity spans more than one snapshot; check the position every Sunday.`,
      cost: `the $${capital} stays in the position; no new capital`,
      time: `${hold} days, 2 minutes a check`,
    },
    {
      text: riskBand === 'High'
        ? `Exit rule: if ${p.name}'s TVL falls another 15% or withdrawals pause, withdraw the same day and stop; this is a Caution row.`
        : `Exit rule: if ${p.name}'s TVL falls 25% from today or a launch is announced with no points conversion, withdraw within a week.`,
      cost: 'about $4 of gas to unwind',
      time: '10 minutes when triggered',
    },
    {
      text: `Claim only from the link ${p.name} publishes on its own page, and log wallet, dates and transactions so the position can be repeated or unwound.`,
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
    farm_steps: row.farm_steps,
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
