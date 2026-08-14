import { describe, expect, it } from "vitest";

import { CANTON_FUNDING_ASSETS, getCantonFundingAsset, walletFacingAssetSymbol } from "./assets";

describe("Canton funding assets", () => {
  it("exposes CUSD as the only dollar funding asset with its registry identity", () => {
    expect(CANTON_FUNDING_ASSETS.map(({ symbol }) => symbol)).toEqual([
      "CUSD",
      "CBTC",
      "cETH",
      "CC",
      "USX",
      "aCC",
      "USDC.B",
    ]);
    expect(getCantonFundingAsset("CUSD")).toMatchObject({
      apiSymbol: "CUSD",
      instrumentAdmin:
        "party-28dc4516-b5ca-44ff-86c7-2107e90a6807::1220b8301e18aa8a401d6e34e6c20f8b0243183c514373bca8f1b6b9270246341a9e",
      instrumentId: "481871d4-ca56-42a8-b2d3-4b7d28742946",
    });
    expect(walletFacingAssetSymbol("481871d4-ca56-42a8-b2d3-4b7d28742946")).toBe("CUSD");
    expect(walletFacingAssetSymbol("3574b536-cad1-4074-9b64-859398713ba0")).toBeNull();
  });

  it("exposes USX as a second dollar funding asset with a distinct instrument", () => {
    expect(CANTON_FUNDING_ASSETS.map(({ symbol }) => symbol)).toEqual([
      "CUSD",
      "CBTC",
      "cETH",
      "CC",
      "USX",
      "aCC",
      "USDC.B",
    ]);
    expect(getCantonFundingAsset("USX")).toMatchObject({
      apiSymbol: "USX",
      // Same registrar as CUSD, only the instrumentId differs.
      instrumentAdmin:
        "party-28dc4516-b5ca-44ff-86c7-2107e90a6807::1220b8301e18aa8a401d6e34e6c20f8b0243183c514373bca8f1b6b9270246341a9e",
      instrumentId: "f13199b4-7a1c-493d-908d-99f0d1714e23",
    });
    expect(walletFacingAssetSymbol("f13199b4-7a1c-493d-908d-99f0d1714e23")).toBe("USX");
    expect(walletFacingAssetSymbol("USX")).toBe("USX");
    // The two stablecoins must never be mistaken for one another.
    expect(walletFacingAssetSymbol("481871d4-ca56-42a8-b2d3-4b7d28742946")).toBe("CUSD");
  });

  it("exposes aCC and USDC.B for the ACC-USDCB spot listing", () => {
    expect(CANTON_FUNDING_ASSETS.map(({ symbol }) => symbol)).toEqual([
      "CUSD",
      "CBTC",
      "cETH",
      "CC",
      "USX",
      "aCC",
      "USDC.B",
    ]);
    expect(getCantonFundingAsset("aCC")).toMatchObject({
      apiSymbol: "aCC",
      instrumentAdmin: "acme-lp::1220a7daf7140e112f15a46f2daa52fe9c8651024ff8705bb23c494275dd02209596",
      instrumentId: "aCC",
    });
    expect(getCantonFundingAsset("USDC.B")).toMatchObject({
      apiSymbol: "USDC.B",
      instrumentAdmin:
        "cantonwallet-asset-relayer-instrument-operator::12202e6dd1f885994b22ca64e10582328bcd1a31b4fe69bf529982d31d57c8cab71c",
      instrumentId: "USDC.B",
    });
  });

  it("recognizes aCC case-insensitively without colliding with CC", () => {
    expect(walletFacingAssetSymbol("aCC")).toBe("aCC");
    expect(walletFacingAssetSymbol("ACC")).toBe("aCC");
    expect(walletFacingAssetSymbol("acc")).toBe("aCC");
    // CC must keep resolving to plain CC, not be swallowed by the new "ACC" branch.
    expect(walletFacingAssetSymbol("CC")).toBe("CC");
  });

  it("keeps the dot in USDC.B through wallet-facing normalization", () => {
    // walletFacingAssetSymbol strips whitespace/_/- via /[\s_-]/g but does NOT strip dots,
    // so "USDC.B" must normalize to itself, not collapse to a dot-free "USDCB".
    expect(walletFacingAssetSymbol("USDC.B")).toBe("USDC.B");
    expect(walletFacingAssetSymbol("usdc.b")).toBe("USDC.B");
    expect(walletFacingAssetSymbol("  USDC.B  ")).toBe("USDC.B");
  });
});
