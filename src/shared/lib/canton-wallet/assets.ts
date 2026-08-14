export type CantonFundsAsset = "CC" | "CUSD" | "CBTC" | "cETH" | "USX" | "aCC" | "USDC.B";
export type CantonFundsApiAsset = "CC" | "CUSD" | "CBTC" | "cETH" | "USX" | "aCC" | "USDC.B";

export type CantonFundingAsset = {
  symbol: CantonFundsAsset;
  apiSymbol: CantonFundsApiAsset;
  instrumentAdmin: string | null;
  instrumentId: string | null;
};

export const CANTON_FUNDING_ASSETS: readonly CantonFundingAsset[] = [
  {
    symbol: "CUSD",
    apiSymbol: "CUSD",
    instrumentAdmin:
      "party-28dc4516-b5ca-44ff-86c7-2107e90a6807::1220b8301e18aa8a401d6e34e6c20f8b0243183c514373bca8f1b6b9270246341a9e",
    instrumentId: "481871d4-ca56-42a8-b2d3-4b7d28742946",
  },
  {
    symbol: "CBTC",
    apiSymbol: "CBTC",
    instrumentAdmin: "cbtc-network::12205af3b949a04776fc48cdcc05a060f6bda2e470632935f375d1049a8546a3b262",
    instrumentId: "CBTC",
  },
  {
    symbol: "cETH",
    apiSymbol: "cETH",
    instrumentAdmin: "rails-cethMain-1::12200350ba6e96e3b701c3048b5aa013a8c1c08833e8ebf54339cff581055c29003a",
    instrumentId: "cETH",
  },
  { symbol: "CC", apiSymbol: "CC", instrumentAdmin: null, instrumentId: null },
  {
    symbol: "USX",
    apiSymbol: "USX",
    // Same registrar as CUSD; the two are distinguishable only by instrumentId.
    instrumentAdmin:
      "party-28dc4516-b5ca-44ff-86c7-2107e90a6807::1220b8301e18aa8a401d6e34e6c20f8b0243183c514373bca8f1b6b9270246341a9e",
    instrumentId: "f13199b4-7a1c-493d-908d-99f0d1714e23",
  },
  {
    symbol: "aCC",
    apiSymbol: "aCC",
    instrumentAdmin: "acme-lp::1220a7daf7140e112f15a46f2daa52fe9c8651024ff8705bb23c494275dd02209596",
    instrumentId: "aCC",
  },
  {
    symbol: "USDC.B",
    apiSymbol: "USDC.B",
    instrumentAdmin:
      "cantonwallet-asset-relayer-instrument-operator::12202e6dd1f885994b22ca64e10582328bcd1a31b4fe69bf529982d31d57c8cab71c",
    instrumentId: "USDC.B",
  },
] as const;

export function getCantonFundingAsset(symbol: CantonFundsAsset): CantonFundingAsset {
  const asset = CANTON_FUNDING_ASSETS.find((item) => item.symbol === symbol);
  if (!asset) throw new Error(`Unsupported Canton funding asset: ${symbol}`);
  return asset;
}

export function walletFacingAssetSymbol(value: string | null | undefined): CantonFundsAsset | null {
  const normalized = (value || "")
    .trim()
    .toUpperCase()
    .replace(/[\s_-]/g, "");
  if (!normalized) return null;
  if (normalized === "CC" || normalized.includes("CANTONCOIN") || normalized.includes("AMULET")) return "CC";
  if (normalized === "CBTC") return "CBTC";
  if (normalized === "CETH") return "cETH";
  if (
    normalized === "CUSD" ||
    normalized === "481871D4CA5642A8B2D34B7D28742946"
  )
    return "CUSD";
  if (normalized === "USX" || normalized === "F13199B47A1C493D908D99F0D1714E23") return "USX";
  if (normalized === "ACC") return "aCC";
  // The normalizer strips whitespace/_/- but NOT dots, so "USDC.B" survives intact.
  if (normalized === "USDC.B") return "USDC.B";
  return null;
}
