import BigNumber from "bignumber.js";

export const CUSD_TRANSFER_DECIMALS = 10;

export function limitTransferAmountInput(value: string, decimals = CUSD_TRANSFER_DECIMALS): string {
  const match = value.match(/^(\d*)(?:\.(\d*))?$/);
  if (!match || !value.includes(".")) return value;

  return `${match[1]}.${(match[2] ?? "").slice(0, decimals)}`;
}

export function truncateTransferAmount(value: string, decimals = CUSD_TRANSFER_DECIMALS): string {
  const parsed = new BigNumber(value);
  if (!parsed.isFinite()) return "";

  return parsed.decimalPlaces(decimals, BigNumber.ROUND_DOWN).toFixed();
}
