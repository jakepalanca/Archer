"use client";

import { useEffect, useState } from "react";
import "./bets.css";
import { useSession } from "next-auth/react";
import { BetCard } from "@/components/bet-card";

type RawBusEntry = {
  deviceId: number;
  created: string;
  createdTime: string;
  paxLoad: number; // percentage (0–100)
  bus: string;
  busId: number;
  userId: string;
  routeBlockId: string;
  latitude: string;
  longitude: string;
  calculatedCourse: string;
  tripId: string;
  outOfService: number;
  more: string | null;
  totalCap: number;
  color: string;
  busName: string;
  busType: string;
  routeId: string;
  route: string;
  outdated: number;
};

type RouteInfo = {
  key: string;         // routeName
  routeName: string;   // e.g. "Weekender"
  routeIds: string[];  // all routeIds that share this name
  buses: RawBusEntry[];
  avgPaxLoad: number;  // average % full across all those buses
};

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

const PAYOUT_MULTIPLIER = 3;

async function fetchRoutesFromApi(): Promise<RouteInfo[]> {
  const res = await fetch("/api/buses", {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch bus data");
  }

  const data = await res.json();
  const busesObj = data.buses || {};

  const allBusEntries: RawBusEntry[] = [];

  // Structure: { "430139": [ {...}, {...} ], "430735": [ ... ], ... }
  Object.values(busesObj as Record<string, RawBusEntry[]>).forEach(
    (arr: RawBusEntry[]) => {
      if (Array.isArray(arr) && arr.length > 0) {
        const bus = arr[0];
        if (!bus) return;
        if (bus.outOfService === 1 || bus.outdated === 1) return;
        allBusEntries.push(bus);
      }
    }
  );

  // Group by *route name* so all "Weekender" buses are combined
  const routesMap = new Map<string, RouteInfo>();

  for (const bus of allBusEntries) {
    const routeName = bus.route || `Route ${bus.routeId}`;
    const key = routeName;

    let routeInfo = routesMap.get(key);
    if (!routeInfo) {
      routeInfo = {
        key,
        routeName,
        routeIds: [bus.routeId],
        buses: [],
        avgPaxLoad: 0,
      };
      routesMap.set(key, routeInfo);
    } else {
      if (!routeInfo.routeIds.includes(bus.routeId)) {
        routeInfo.routeIds.push(bus.routeId);
      }
    }

    routeInfo.buses.push(bus);
  }

  const routes: RouteInfo[] = Array.from(routesMap.values()).map((r) => {
    const totalPercent = r.buses.reduce(
      (sum, b) => sum + (Number(b.paxLoad) || 0),
      0
    );
    const count = r.buses.length || 1;
    return {
      ...r,
      avgPaxLoad: totalPercent / count,
    };
  });

  routes.sort((a, b) => a.routeName.localeCompare(b.routeName));

  return routes;
}

export default function BetsContent() {
  const [myBets, setMyBets] = useState<BetsHistoryItem[]>([]);
  const [routes, setRoutes] = useState<RouteInfo[]>([]);
  const [routesError, setRoutesError] = useState<string | null>(null);
  const [betError, setBetError] = useState<string | null>(null);


  const [selectedRouteKey, setSelectedRouteKey] = useState<string>("");
  const [newGuess, setNewGuess] = useState<string>("50"); // % guess
  const [newStake, setNewStake] = useState<number>(5);
  const [isPlacingBet, setIsPlacingBet] = useState(false);

  const [lastResult, setLastResult] = useState<{
    name: string;
    result: "win" | "lose";
    stake: number;
    payout: number;
    actualAverage: number;
  } | null>(null);

  const [tokenBalance, setTokenBalance] = useState<number | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const { data: session } = useSession();

  function formatTokens(n: number) {
    return `${Math.round(n)} tokens`;
  }

  // Load routes and refresh periodically
  useEffect(() => {
    let isCancelled = false;

    async function loadRoutes() {
      try {
        setRoutesError(null);
        const r = await fetchRoutesFromApi();
        if (isCancelled) return;
        setRoutes(r);
      } catch (err) {
        console.error("Failed to fetch routes:", err);
        if (!isCancelled) {
          setRoutesError("Could not load bus routes right now.");
        }
      }
    }

    loadRoutes();
    const interval = setInterval(loadRoutes, 30000); // refresh every 30s

    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, []);

  // When routes first load, pick a default and seed guess
  useEffect(() => {
    if (routes.length > 0 && !selectedRouteKey) {
      const first = routes[0];
      setSelectedRouteKey(first.key);
      setNewGuess(first.avgPaxLoad.toFixed(0));
    }
  }, [routes, selectedRouteKey]);

  // Load token balance from /api/tokens when user is known
  useEffect(() => {
    const username = session?.user?.name;
    if (!username) {
      setTokenBalance(null);
      return;
    }

    let cancelled = false;

    async function loadTokens() {
      try {
        setTokenError(null);
        const res = await fetch(
          "/api/tokens?username=" + encodeURIComponent(username ?? ""),
          { cache: "no-store" }
        );
        if (!res.ok) {
          throw new Error("Failed to fetch tokens");
        }
        const data = await res.json();
        if (!cancelled) {
          const bal = Number(data.token_balance);
          setTokenBalance(Number.isFinite(bal) ? bal : 100);
        }
      } catch (err) {
        console.error("Failed to fetch token balance:", err);
        if (!cancelled) {
          setTokenError("Could not load token balance");
          setTokenBalance(null);
        }
      }
    }

    loadTokens();

    return () => {
      cancelled = true;
    };
  }, [session]);

  // Load previous bets for the signed in user, map to UI shape, and filter junk
  useEffect(() => {
    const username = session?.user?.name;
    if (!username) {
      setMyBets([]);
      return;
    }

    fetch("/api/bets/my-bets?username=" + encodeURIComponent(username))
      .then((res) => res.json())
      .then((data) => {
        if (!data || !Array.isArray(data.bets)) {
          setMyBets([]);
          return;
        }

        const mapped: BetsHistoryItem[] = data.bets
          .map((b: any): BetsHistoryItem | null => {
            if (!b) return null;

            const betCategory = b.betCategory;
            const guess = b.guess;
            const wagerAmount = b.wagerAmount;
            const winningBet = b.winningBet;

            if (typeof betCategory !== "string") return null;

            const numericGuess = Number(guess);
            const stake =
              typeof wagerAmount === "number" && !Number.isNaN(wagerAmount)
                ? wagerAmount
                : 0;
            const winning = Boolean(winningBet);
            const payout = winning
              ? Math.round(stake * PAYOUT_MULTIPLIER)
              : 0;

            return {
              id: b._id ?? `db-${betCategory}-${guess ?? ""}`,
              name: betCategory,
              guess: Number.isFinite(numericGuess) ? numericGuess : 0,
              stake,
              payout,
              result: winning ? "win" : "lose",
              oddsType: "decimal",
              odds: PAYOUT_MULTIPLIER,
            };
          })
          .filter((b: BetsHistoryItem | null): b is BetsHistoryItem => b !== null);

        setMyBets(mapped);
      })
      .catch((err) => {
        console.error("Failed to fetch bets:", err);
        setMyBets([]);
      });
  }, [session]);

  const selectedRoute =
    routes.find((r) => r.key === selectedRouteKey) || null;

  async function handlePlacePaxLoadBet() {
    if (!selectedRouteKey) return;
    if (!newStake || newStake <= 0) return;

    const numericGuess = Number(newGuess);
    if (!Number.isFinite(numericGuess)) return;

    const clampedGuess = Math.max(0, Math.min(100, numericGuess));

    // Optional: front-end guard to avoid obviously impossible bets
    if (tokenBalance != null && newStake > tokenBalance) {
      setBetError(
        `You tried to wager ${newStake} but only have ${tokenBalance} tokens.`
      );
      return;
    }

    setIsPlacingBet(true);
    setBetError(null);

    try {
      // Get fresh data at the moment of the bet
      const latestRoutes = await fetchRoutesFromApi();
      const routeNow =
        latestRoutes.find((r) => r.key === selectedRouteKey) ?? selectedRoute;

      if (!routeNow) {
        console.error("Selected route not found");
        setBetError("Selected route could not be found.");
        return;
      }

      const actualAverage = routeNow.avgPaxLoad; // 0–100 %

      const tolerance = 3;
      const diff = Math.abs(clampedGuess - actualAverage);
      const win = diff <= tolerance;

      const payout = win ? Math.round(newStake * PAYOUT_MULTIPLIER) : 0;
      const betName = `Average pax load on ${routeNow.routeName} (%)`;

      const username = session?.user?.name ?? undefined;

      // --- POST TO BACKEND FIRST ---
      const res = await fetch("/api/bets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guess: String(clampedGuess),
          wagerAmount: newStake,
          winningBet: win,
          betCategory: betName,
          username,
        }),
      });

      if (!res.ok) {
        // Backend may send a JSON error with "message"
        let msg = "Could not place bet.";
        try {
          const data = await res.json();
          if (data?.message) msg = data.message;
        } catch {
          // ignore JSON parse errors
        }

        setBetError(msg);
        return; // IMPORTANT: do not update UI state as if bet succeeded
      }

      // --- ONLY HERE: update UI state because the bet was accepted ---

      const historyItem: BetsHistoryItem = {
        id: Date.now(),
        name: betName,
        guess: clampedGuess,
        stake: newStake,
        payout,
        result: win ? "win" : "lose",
        oddsType: "decimal",
        odds: PAYOUT_MULTIPLIER,
      };

      setMyBets((prev) => [historyItem, ...prev]);

      // Sync local tokens with what the server should have done
      setTokenBalance((prev) => {
        if (prev == null) return prev;
        let next = prev - newStake;
        if (win) {
          next += payout;
        }
        return next;
      });

      setLastResult({
        name: betName,
        result: win ? "win" : "lose",
        stake: newStake,
        payout,
        actualAverage,
      });

      // Adjust guess toward reality for next round
      setNewGuess(actualAverage.toFixed(0));
    } catch (err) {
      console.error("Error placing bet:", err);
      setBetError("Something went wrong while placing your bet.");
    } finally {
      setIsPlacingBet(false);
    }
  }


  return (
    <main className="flex min-h-screen w-[90%] m-5 flex-col items-center">
      <div className="banner-div w-full h-50 relative flex items-center justify-between rounded-xl p-4">
        <h1 className="text-white text-4xl font-bold">Bus Load Bets</h1>
        <div className="text-right">
          <div className="text-xs text-white/80 uppercase tracking-wide">
            Token Balance
          </div>
          <div className="text-lg font-semibold text-white">
            {tokenBalance != null ? `${tokenBalance} tokens` : "—"}
          </div>
          {tokenError && (
            <div className="text-[10px] text-red-200 mt-1">
              {tokenError}
            </div>
          )}
        </div>
      </div>

      <div className="betting-content flex flex-col lg:flex-row justify-around w-full mt-8 gap-6 text-black">
        {/* Left: bet on average paxLoad % */}
        <div className="flex flex-col w-full lg:w-1/2 p-4 rounded-xl bg-white/80 shadow-md">
          <h2 className="text-2xl font-bold mb-4 text-center">
            Bet on Average Bus Load (%)
          </h2>

          {/* Route selector */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              Choose a route
            </label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2 mb-2 bg-white"
              value={selectedRouteKey}
              onChange={(e) => setSelectedRouteKey(e.target.value)}
              disabled={routes.length === 0}
            >
              {routes.length === 0 ? (
                <option value="">
                  {routesError || "Loading routes..."}
                </option>
              ) : (
                routes.map((route) => (
                  <option key={route.key} value={route.key}>
                    {route.routeName} ({route.buses.length} buses live)
                  </option>
                ))
              )}
            </select>

            {routesError && (
              <p className="text-xs text-red-600">{routesError}</p>
            )}
          </div>

          {/* Guess + stake */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="col-span-2">
              <label className="text-sm font-medium">
                Your guess for average passenger load (%)
              </label>
              <input
                className="w-full border border-gray-300 rounded-md px-2 py-1"
                value={newGuess}
                onChange={(e) => setNewGuess(e.target.value)}
                inputMode="numeric"
                type="number"
                min={0}
                max={100}
              />
              <p className="text-[11px] text-gray-500 mt-1">
                You win if you&apos;re within ±3 percentage points.
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Stake</label>
              <input
                type="number"
                className="w-full border border-gray-300 rounded-md px-2 py-1"
                value={newStake}
                onChange={(e) =>
                  setNewStake(Number(e.target.value || 0))
                }
              />
            </div>
          </div>

          <div className="mt-3 text-center">
            <div className="mt-3 text-center">
              <button
                className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
                onClick={handlePlacePaxLoadBet}
                disabled={
                  isPlacingBet ||
                  !selectedRouteKey ||
                  !newStake ||
                  Number.isNaN(Number(newGuess)) ||
                  (tokenBalance != null && newStake > tokenBalance)
                }
              >
                {isPlacingBet ? "Checking buses..." : "Place Bet"}
              </button>
              {tokenBalance != null && newStake > tokenBalance && (
                <p className="text-xs text-red-600 mt-1">
                  Not enough tokens to place this bet.
                </p>
              )}
              {betError && (
                <p className="text-xs text-red-600 mt-1">
                  {betError}
                </p>
              )}
            </div>


            {tokenBalance != null && newStake > tokenBalance && (
              <p className="text-xs text-red-600 mt-1">
                Not enough tokens to place this bet.
              </p>
            )}
          </div>

          {/* Result panel */}
          <div className="mt-6 p-4 rounded-lg border border-gray-200 bg-gray-50">
            <h3 className="text-lg font-semibold mb-2 text-center">
              Last Result
            </h3>
            {lastResult ? (
              <div className="text-center">
                <div className="font-semibold mb-1">{lastResult.name}</div>
                <div className="text-sm text-gray-700 mb-1">
                  Actual average load:{" "}
                  <span className="font-bold">
                    {lastResult.actualAverage.toFixed(1)}%
                  </span>
                </div>
                <div
                  className={`text-xl font-extrabold mb-1 ${lastResult.result === "win"
                    ? "text-green-600"
                    : "text-red-600"
                    }`}
                >
                  {lastResult.result === "win" ? "YOU WIN!" : "YOU LOSE"}
                </div>
                <div className="text-sm text-gray-700">
                  Stake: {formatTokens(lastResult.stake)}
                </div>
                <div className="text-sm text-gray-700">
                  Payout: {formatTokens(lastResult.payout)}
                </div>
              </div>
            ) : (
              <p className="text-center text-gray-500 text-sm">
                Place a bet to see your result instantly.
              </p>
            )}
          </div>
        </div>

        {/* Right: history */}
        <div className="flex flex-col w-full lg:w-1/2 p-4 rounded-xl bg-white/80 shadow-md">
          <h2 className="text-2xl font-bold mb-4 text-center">Bet History</h2>
          {myBets.length > 0 ? (
            <ul className="divide-y divide-gray-200">
              {myBets.map((bet) => (
                <BetCard key={bet.id} bet={bet} />
              ))}
            </ul>
          ) : (
            <p className="text-center text-gray-600">
              No bets yet. Pick a route and guess its average pax load (%).
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
