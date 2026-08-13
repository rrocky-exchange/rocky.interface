/**
 * DEMO PRESENTATION ONLY — displayed Open Interest carries a synthetic uplift.
 *
 * The exchange runs as a demo whose only participants are the house market-making
 * accounts, and `rocky-flatten.timer` zeroes their positions every 30s, so the
 * real `ticker.open_interest` sits near zero. For demo purposes the SymbolBar
 * shows the real value plus the uplift produced here.
 *
 * This affects DISPLAY ONLY. Nothing here touches order placement, margin,
 * liquidation, funding, or any settlement path — those all read the real value
 * from the backend. To remove the uplift entirely, set `DEMO_OI_UPLIFT_ENABLED`
 * to false (or delete this module and its single call site in
 * `useMarketInfoAdapter.ts`).
 */

export const DEMO_OI_UPLIFT_ENABLED = true;

/** Uplift band, in USD. */
export const DEMO_OI_MIN_USD = 2_000_000;
export const DEMO_OI_MAX_USD = 4_000_000;

/**
 * How long a given uplift value holds before drifting to the next one.
 * Re-randomising on every React render would make the number jitter visibly on
 * each websocket tick; bucketing by time keeps it steady, then lets it drift.
 */
export const DEMO_OI_DRIFT_MS = 60_000;

/**
 * FNV-1a followed by a murmur3 avalanche finalizer.
 *
 * The finalizer is not optional here: consecutive drift buckets are consecutive
 * integers, and plain FNV-1a leaves enough structure in the low bits that
 * `hash % n` over successive buckets walks a visible arithmetic ramp — the
 * displayed figure would climb by a near-constant step each minute and then
 * wrap, which reads as obviously generated. Avalanching decorrelates adjacent
 * buckets so the series looks unpatterned.
 */
function hash32(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Synthetic uplift for one market, in USD, always within
 * [DEMO_OI_MIN_USD, DEMO_OI_MAX_USD].
 *
 * Deterministic in (symbol, time bucket): stable across re-renders inside a
 * bucket, different per market, and drifting between buckets so it reads as a
 * live figure rather than a constant.
 */
export function demoOpenInterestUplift(symbol: string, nowMs: number): number {
  if (!DEMO_OI_UPLIFT_ENABLED) return 0;
  const bucket = Math.floor(nowMs / DEMO_OI_DRIFT_MS);
  const unit = (hash32(`${symbol}#${bucket}`) % 1_000_000) / 1_000_000; // [0,1)
  return DEMO_OI_MIN_USD + unit * (DEMO_OI_MAX_USD - DEMO_OI_MIN_USD);
}

/**
 * Open Interest as displayed. A null real value still yields the uplift, so the
 * stat never falls back to "-" mid-demo.
 */
export function displayOpenInterestUsd(
  realOpenInterestUsd: number | null,
  symbol: string,
  nowMs: number
): number | null {
  const uplift = demoOpenInterestUplift(symbol, nowMs);
  if (uplift === 0) return realOpenInterestUsd;
  return (realOpenInterestUsd ?? 0) + uplift;
}
