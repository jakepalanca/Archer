type BetsHistoryItem = {
  id: string | number;
  name: string;
  guess: number;
  stake: number;
  payout: number;
  result: "win" | "lose";
  oddsType?: string;
  odds?: number;
};

interface BetCardProps {
  bet: BetsHistoryItem;
  children?: React.ReactNode;
}

function formatTokens(n: number) {
  return `${Math.round(n)} tokens`;
}

export function BetCard({ bet, children }: BetCardProps) {
  return (
    <li className="py-3 text-sm border-b border-gray-200 last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex-1">
          <span className="font-semibold block">{bet.name}</span>
          {bet.odds != null && (
            <span className="text-xs text-gray-500">
              ({bet.oddsType ?? "decimal"}: {String(bet.odds)})
            </span>
          )}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs sm:text-sm text-gray-700">
          {children ? (
            children
          ) : (
            <>
              <span>
                Stake: <span className="font-medium">{formatTokens(bet.stake ?? 0)}</span>
              </span>
              <span>
                Payout: <span className="font-medium">{formatTokens(bet.payout ?? 0)}</span>
              </span>
              <span
                className={`font-bold ${
                  bet.result === "win" ? "text-green-600" : "text-red-600"
                }`}
              >
                {String(bet.result).toUpperCase()}
              </span>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
