import { describe, expect, it } from "vitest";

import { SPOT_MARKETS, resolveSpotMarket, toSpotDisplayAsset } from "./spotMarkets";

describe("SPOT_MARKETS", () => {
  it("maps every route to its backend symbol (apiSymbol == routeSymbol)", () => {
    expect(SPOT_MARKETS.map(({ routeSymbol, apiSymbol }) => ({ routeSymbol, apiSymbol }))).toEqual([
      { routeSymbol: "CBTC-CUSD", apiSymbol: "CBTC-CUSD" },
      { routeSymbol: "CETH-CUSD", apiSymbol: "CETH-CUSD" },
      { routeSymbol: "CC-CUSD", apiSymbol: "CC-CUSD" },
      { routeSymbol: "CETH-CBTC", apiSymbol: "CETH-CBTC" },
      { routeSymbol: "CBTC-USX", apiSymbol: "CBTC-USX" },
      { routeSymbol: "ACC-USDCB", apiSymbol: "ACC-USDCB" },
    ]);
  });

  it("lists aCC/USDC.B with a dot-free route symbol despite the dotted quote asset name", () => {
    const m = resolveSpotMarket("ACC-USDCB");
    expect(m.routeSymbol).toBe("ACC-USDCB");
    expect(m.apiSymbol).toBe("ACC-USDCB");
    expect(m.displayBase).toBe("aCC");
    expect(m.displayQuote).toBe("USDC.B");
    expect(m.apiBase).toBe("ACC");
    expect(m.apiQuote).toBe("USDCB");
    expect(m.chartSource).toBe("native"); // no Binance listing
    expect(m.chartSymbol).toBe("ACC-USDCB");
    // The dot in "USDC.B" is display-only: a dot in a market symbol breaks NATS
    // subject routing and the matching engine's character whitelist, so the route
    // (and every market-scoped endpoint keyed on it) must stay dot-free even though
    // the display quote keeps the dot.
    expect(m.routeSymbol).not.toContain(".");
    expect(m.apiSymbol).not.toContain(".");
    expect(m.displayQuote).toContain(".");
  });

  it("lists the USX-quoted CBTC pair off our own klines", () => {
    const m = resolveSpotMarket("CBTC-USX");
    expect(m.routeSymbol).toBe("CBTC-USX");
    expect(m.displayBase).toBe("CBTC");
    expect(m.displayQuote).toBe("USX");
    expect(m.apiQuote).toBe("USX");
    // 不直连 Binance —— 行情走本所 /api/v3/klines。
    expect(m.chartSource).toBe("native");
    expect(m.chartSymbol).toBe("CBTC-USX");
  });

  it("lists CC-CUSD so it appears in the market dropdown", () => {
    const cc = resolveSpotMarket("CC-CUSD");
    expect(cc.routeSymbol).toBe("CC-CUSD");
    expect(cc.displayBase).toBe("CC");
    expect(cc.displayQuote).toBe("CUSD");
    expect(cc.chartSource).toBe("native"); // no Binance listing
  });

  it("lists the crypto-quoted CETH-CBTC pair", () => {
    const m = resolveSpotMarket("CETH-CBTC");
    expect(m.routeSymbol).toBe("CETH-CBTC");
    expect(m.displayBase).toBe("cETH");
    expect(m.displayQuote).toBe("CBTC");
    expect(m.apiBase).toBe("CETH");
    expect(m.apiQuote).toBe("CBTC");
    expect(m.chartSource).toBe("native");
  });

  it("uses the approved CBTC display capitalization", () => {
    expect(resolveSpotMarket("CBTC-CUSD").displayBase).toBe("CBTC");
  });

  it("uses the approved cETH display capitalization", () => {
    expect(resolveSpotMarket("CETH-CUSD").displayBase).toBe("cETH");
  });
});

describe("resolveSpotMarket", () => {
  it("resolves routes case-insensitively and defaults safely", () => {
    expect(resolveSpotMarket("cbtc-cusd").routeSymbol).toBe("CBTC-CUSD");
    expect(resolveSpotMarket("  cbtc-cusd  ").apiSymbol).toBe("CBTC-CUSD");
    expect(resolveSpotMarket("unknown").routeSymbol).toBe("CBTC-CUSD");
    expect(resolveSpotMarket(undefined).routeSymbol).toBe("CBTC-CUSD");
  });

  it("resolves the non-default CETH market", () => {
    expect(resolveSpotMarket("  ceth-cusd  ").apiSymbol).toBe("CETH-CUSD");
  });
});

describe("toSpotDisplayAsset", () => {
  it("returns the backend asset label unchanged (already public: CUSD/CBTC/cETH/CC)", () => {
    expect(toSpotDisplayAsset("CUSD")).toBe("CUSD");
    expect(toSpotDisplayAsset("CBTC")).toBe("CBTC");
    expect(toSpotDisplayAsset("cETH")).toBe("cETH");
  });
});
