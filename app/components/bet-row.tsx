// inside the file or as a separate component file
import React, { useState } from "react";

function formatTokens(n: number) {
  return `${Math.round(n)} tokens`;
}

//convert various odds formats to decimal
function oddsToDecimal(
  oddsValue: number | string,
  oddsType: "decimal" | "american" | "fractional" = "decimal"
) {
  if (oddsType === "decimal") return Number(oddsValue) || 0;
  if (oddsType === "american") {
    const v = Number(oddsValue);
    if (v > 0) return 1 + v / 100;
    if (v < 0) return 1 + 100 / Math.abs(v);
    return 1;
  }
  if (oddsType === "fractional") {
    if (typeof oddsValue !== "string") return 0;
    const [num, den] = oddsValue.split("/").map(Number);
    if (!isFinite(num) || !isFinite(den) || den === 0) return 0;
    return 1 + num / den;
  }
  return 0;
}

type BetRowProps = {
  bet: {
    id: number;
    name: string;
    odds?: number | string;
    oddsType?: "decimal" | "american" | "fractional";
    multiplier?: number;
  };
  handlePlaceBet: (bet: any, stake: number, payout: number) => void;
  // interpretMultiplier: if true, bet.multiplier is 'payout for $1'
  interpretMultiplier?: boolean;
};

export function BetRow({
  bet,
  handlePlaceBet,
  interpretMultiplier = false,
}: BetRowProps) {
  const [stake, setStake] = useState<number | string>(5);

  // derive decimal odds:
  const stakeNum = typeof stake === "string" ? 0 : stake;
  const decimalOdds = interpretMultiplier
    ? Number(bet.multiplier ?? 0) // if multiplier present, treat as payout per $1
    : oddsToDecimal(bet.odds ?? 1, bet.oddsType ?? "decimal");

  const totalReturn = stakeNum * decimalOdds;

  const profit = totalReturn - stakeNum;

  return (
    <div className="py-2">
      <div className="font-semibold">{bet.name}</div>
      <div className="flex flex-row items-center gap-5 mt-2">
        <input
          type="number"
          step={1}
          value={stake}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "") {
              setStake("");
            } else {
              setStake(Math.max(0, Number(val) || 0));
            }
          }}
          onBlur={(e) => {
            if (e.target.value === "") {
              setStake(0);
            }
          }}
          className="w-28 px-2 py-1 border rounded"
        />
        <div className="text-sm">
          {formatTokens(totalReturn)} total ({formatTokens(profit)} profit)
        </div>
        <button
          className="ml-2 px-3 py-1 bg-blue-600 text-white rounded"
          onClick={() => handlePlaceBet(bet, stakeNum, totalReturn)}
        >
          Place bet
        </button>
      </div>
      <div className="text-xs text-gray-500 mt-1">
        Odds: {bet.odds ?? bet.multiplier ?? "—"} (
        {bet.oddsType ?? (bet.multiplier ? "multiplier" : "decimal")})
      </div>
    </div>
  );
}
