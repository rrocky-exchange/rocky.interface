import { describe, expect, it } from "vitest";

import {
  DEMO_OI_DRIFT_MS,
  DEMO_OI_MAX_USD,
  DEMO_OI_MIN_USD,
  demoOpenInterestUplift,
  displayOpenInterestUsd,
} from "./demoOpenInterest";

/** Aligned to a drift-bucket boundary so "same bucket" assertions are exact. */
const T0 = Math.floor(1_760_000_000_000 / DEMO_OI_DRIFT_MS) * DEMO_OI_DRIFT_MS;

describe("demoOpenInterestUplift", () => {
  it("always lands inside the 2M-4M band", () => {
    for (const symbol of ["BTC", "ETH", "CC", "SOL", "DOGE"]) {
      for (let i = 0; i < 500; i++) {
        const value = demoOpenInterestUplift(symbol, T0 + i * DEMO_OI_DRIFT_MS);
        expect(value).toBeGreaterThanOrEqual(DEMO_OI_MIN_USD);
        expect(value).toBeLessThanOrEqual(DEMO_OI_MAX_USD);
      }
    }
  });

  it("is stable within a drift bucket so the stat does not jitter per render", () => {
    const a = demoOpenInterestUplift("BTC", T0);
    const b = demoOpenInterestUplift("BTC", T0 + DEMO_OI_DRIFT_MS - 1);
    expect(b).toBe(a);
  });

  it("drifts to a different value in the next bucket", () => {
    const a = demoOpenInterestUplift("BTC", T0);
    const b = demoOpenInterestUplift("BTC", T0 + DEMO_OI_DRIFT_MS);
    expect(b).not.toBe(a);
  });

  it("differs per market at the same instant", () => {
    const btc = demoOpenInterestUplift("BTC", T0);
    const eth = demoOpenInterestUplift("ETH", T0);
    expect(btc).not.toBe(eth);
  });

  it("does not walk a visible arithmetic ramp between consecutive buckets", () => {
    // Consecutive buckets are consecutive integers. Without an avalanche step
    // in the hash, `hash % n` climbs by a near-constant amount each bucket and
    // then wraps — on screen that is a sawtooth anyone watching would clock as
    // generated. Guard the property, not the implementation.
    const steps: number[] = [];
    for (let i = 1; i < 200; i++) {
      steps.push(
        demoOpenInterestUplift("BTC", T0 + i * DEMO_OI_DRIFT_MS) -
          demoOpenInterestUplift("BTC", T0 + (i - 1) * DEMO_OI_DRIFT_MS)
      );
    }
    const distinct = new Set(steps.map((s) => Math.round(s / 1000))).size;
    expect(distinct).toBeGreaterThan(100);
  });

  it("spreads across the band rather than clustering", () => {
    const samples = Array.from({ length: 400 }, (_, i) => demoOpenInterestUplift("BTC", T0 + i * DEMO_OI_DRIFT_MS));
    const mid = (DEMO_OI_MIN_USD + DEMO_OI_MAX_USD) / 2;
    const below = samples.filter((v) => v < mid).length;
    // A degenerate generator (constant, or stuck in one half) would fail this.
    expect(below).toBeGreaterThan(samples.length * 0.3);
    expect(below).toBeLessThan(samples.length * 0.7);
  });
});

describe("displayOpenInterestUsd", () => {
  it("adds the uplift on top of the real value", () => {
    const real = 12_345;
    const shown = displayOpenInterestUsd(real, "BTC", T0);
    expect(shown).toBe(real + demoOpenInterestUplift("BTC", T0));
  });

  it("still yields a number when the real value is unavailable", () => {
    const shown = displayOpenInterestUsd(null, "BTC", T0);
    expect(shown).toBe(demoOpenInterestUplift("BTC", T0));
    expect(shown).toBeGreaterThanOrEqual(DEMO_OI_MIN_USD);
  });
});
