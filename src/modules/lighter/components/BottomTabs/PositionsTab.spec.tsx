import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { useSWRConfig } from "swr";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useClosePositionHandler } from "@/modules/lighter/api";
import { closePosition } from "@/modules/lighter/api/custom/client";
import { useCantonSession } from "@/shared/lib/canton-wallet/useCantonSession";
import { helperToast } from "lib/helperToast";

import { PositionsTab } from "./PositionsTab";
import { usePositionsAdapter, type LighterPosition } from "../../adapters/usePositionsAdapter";

vi.mock("@/modules/lighter/api", () => ({
  useClosePositionHandler: vi.fn(),
}));
vi.mock("@/modules/lighter/api/custom/client", () => ({
  closePosition: vi.fn(),
}));
vi.mock("@/shared/lib/canton-wallet/useCantonSession", () => ({
  useCantonSession: vi.fn(),
}));
vi.mock("lib/chains", () => ({
  useChainId: () => ({ chainId: 42161 }),
}));
vi.mock("lib/helperToast", () => ({
  helperToast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));
vi.mock("swr", () => ({
  useSWRConfig: vi.fn(),
}));
vi.mock("../../adapters/usePositionsAdapter", () => ({
  usePositionsAdapter: vi.fn(),
}));
vi.mock("./TpSlPositionModal", () => ({
  TpSlPositionModal: () => null,
}));
vi.mock("components/Modal/Modal", () => ({
  default: ({
    isVisible,
    label,
    children,
  }: {
    isVisible?: boolean;
    label?: React.ReactNode;
    children?: React.ReactNode;
  }) =>
    isVisible ? (
      <div role="dialog" aria-label={String(label)}>
        {children}
      </div>
    ) : null,
}));

const i18n = setupI18n({ locale: "en", messages: { en: {} } });
const mUseClosePositionHandler = vi.mocked(useClosePositionHandler);
const mSubmitPositionClose = vi.mocked(closePosition);
const mUseCantonSession = vi.mocked(useCantonSession);
const mUsePositionsAdapter = vi.mocked(usePositionsAdapter);
const mUseSWRConfig = vi.mocked(useSWRConfig);
const mMutate = vi.fn();
const mSingleClose = vi.fn();

const positions: LighterPosition[] = [
  {
    positionId: "position-btc",
    symbol: "BTC-PERP",
    market: "BTC",
    leverage: "10x",
    side: "long",
    size: 100,
    sizeTokenAmount: 0.01,
    positionValue: 636,
    entryPrice: 63_000,
    markPrice: 63_600,
    liqPrice: 55_000,
    unrealizedPnl: 6,
    unrealizedPnlPct: 0.95,
    margin: 63.6,
    funding: 0,
    takeProfit: null,
    stopLoss: null,
  },
  {
    positionId: "position-eth",
    symbol: "ETH-PERP",
    market: "ETH",
    leverage: "5x",
    side: "short",
    size: 100,
    sizeTokenAmount: 0.05,
    positionValue: 94,
    entryPrice: 1_900,
    markPrice: 1_880,
    liqPrice: 2_100,
    unrealizedPnl: 1,
    unrealizedPnlPct: 1.05,
    margin: 18.8,
    funding: 0,
    takeProfit: null,
    stopLoss: null,
  },
];

function renderPositions() {
  return render(
    <I18nProvider i18n={i18n}>
      <PositionsTab />
    </I18nProvider>
  );
}

beforeEach(() => {
  mUsePositionsAdapter.mockReturnValue(positions);
  mUseClosePositionHandler.mockReturnValue({
    closePositionViaApi: mSingleClose,
    isApiEnabled: true,
    isReady: true,
  });
  mUseCantonSession.mockReturnValue({
    connected: true,
    party: "test-party",
    username: "tester",
  } as ReturnType<typeof useCantonSession>);
  mUseSWRConfig.mockReturnValue({ mutate: mMutate } as unknown as ReturnType<typeof useSWRConfig>);
  mSubmitPositionClose.mockResolvedValue({} as Awaited<ReturnType<typeof closePosition>>);
  mMutate.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("PositionsTab close all", () => {
  it("opens a confirmation dialog from a real close-all button", () => {
    const view = renderPositions();
    const closeAll = view.getByRole("button", { name: "Close all open positions" });

    expect((closeAll as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(closeAll);

    const dialog = view.getByRole("dialog", { name: "Close All Positions" });
    expect(within(dialog).getByText("Submit close orders for all 2 open positions?")).toBeTruthy();
  });

  it("submits every position sequentially and refreshes the positions and orders", async () => {
    const view = renderPositions();
    fireEvent.click(view.getByRole("button", { name: "Close all open positions" }));
    fireEvent.click(within(view.getByRole("dialog")).getByRole("button", { name: "Close All" }));

    await waitFor(() => expect(mSubmitPositionClose).toHaveBeenCalledTimes(2));
    expect(mSubmitPositionClose).toHaveBeenNthCalledWith(
      1,
      42161,
      "position-btc",
      { symbol: "BTC-PERP", side: "long", qty: "0.01", markPrice: "63600" },
      "test-party"
    );
    expect(mSubmitPositionClose).toHaveBeenNthCalledWith(
      2,
      42161,
      "position-eth",
      { symbol: "ETH-PERP", side: "short", qty: "0.05", markPrice: "1880" },
      "test-party"
    );
    await waitFor(() => expect(helperToast.success).toHaveBeenCalledWith("2 close orders submitted"));
    expect(mMutate).toHaveBeenCalledWith(["primit-positions", 42161, "test-party"], undefined, {
      revalidate: true,
    });
    expect(mMutate).toHaveBeenCalledWith(["primit-orders", 42161, "test-party"], undefined, {
      revalidate: true,
    });
  });

  it("continues after one close fails and reports both result counts", async () => {
    mSubmitPositionClose
      .mockRejectedValueOnce(new Error("rejected"))
      .mockResolvedValueOnce({} as Awaited<ReturnType<typeof closePosition>>);
    const view = renderPositions();
    fireEvent.click(view.getByRole("button", { name: "Close all open positions" }));
    fireEvent.click(within(view.getByRole("dialog")).getByRole("button", { name: "Close All" }));

    await waitFor(() => expect(mSubmitPositionClose).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(helperToast.success).toHaveBeenCalledWith("1 close orders submitted"));
    expect(helperToast.error).toHaveBeenCalledWith("1 positions could not be closed");
  });

  it("disables close all when there are no positions", () => {
    mUsePositionsAdapter.mockReturnValue([]);
    const view = renderPositions();

    expect((view.getByRole("button", { name: "Close all open positions" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("ships Traditional Chinese copy for the close-all flow", () => {
    const catalog = readFileSync("src/shared/locales/zh/messages.po", "utf8");

    expect(catalog).toContain('msgid "Close All Positions"\nmsgstr "全部平倉"');
    expect(catalog).toContain('msgid "Closing..."\nmsgstr "平倉中..."');
    expect(catalog).toContain(
      'msgid "Submit close orders for all {0} open positions?"\nmsgstr "確定要為 {0} 個未平倉倉位提交平倉委託嗎？"'
    );
    expect(catalog).toContain('msgstr "系統將依目前最佳可成交價格逐筆平倉，此操作無法復原。"');
  });
});
