"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Clock3, ExternalLink, MapPin, Trash2 } from "lucide-react";

type TripHistoryItem = {
  id: string;
  placeId?: string | number;
  name: string;
  description?: string;
  category?: string;
  imageUrl?: string;
  hours?: string;
  latitude: number;
  longitude: number;
  savedAt: number;
};

const HISTORY_KEY = "uga-trip-history";

const formatRelativeTime = (timestamp: number) => {
  const diff = Date.now() - timestamp;
  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)} min ago`;
  if (diff < 86_400_000) return `${Math.round(diff / 3_600_000)} hr ago`;
  return new Date(timestamp).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatDateTime = (timestamp: number) =>
  new Date(timestamp).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function Recenter({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], 16);
  }, [lat, lon, map]);
  return null;
}

function PlaceMiniMap({ lat, lon, name }: { lat: number; lon: number; name: string }) {
  const placeIcon = useMemo(
    () =>
      L.icon({
        iconUrl:
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='42' height='56' viewBox='0 0 42 56' fill='none'><path d='M21 56C21 56 42 35.4 42 21C42 9.4 32.6 0 21 0C9.4 0 0 9.4 0 21C0 35.4 21 56 21 56Z' fill='%23BA0C2F'/><circle cx='21' cy='21' r='8' fill='white'/></svg>",
        iconSize: [30, 40],
        iconAnchor: [15, 40],
      }),
    []
  );

  return (
    <div className="h-full min-h-[160px] rounded-xl overflow-hidden border border-neutral-200 bg-neutral-50">
      <MapContainer
        center={[lat, lon]}
        zoom={15}
        zoomControl={false}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://stadiamaps.com/">Stadia Maps</a>'
        />
        <Recenter lat={lat} lon={lon} />
        <Marker position={[lat, lon]} icon={placeIcon} title={name} />
      </MapContainer>
    </div>
  );
}

export default function HistoryPage() {
  const [entries, setEntries] = useState<TripHistoryItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadEntriesFromStorage = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const valid: TripHistoryItem[] = Array.isArray(parsed)
        ? parsed.filter(
            (item) =>
              typeof item.name === "string" &&
              typeof item.latitude === "number" &&
              typeof item.longitude === "number" &&
              typeof item.savedAt === "number"
          )
        : [];

      setEntries(valid);
      setSelectedId((current) => {
        if (!valid.length) return null;
        if (current && valid.some((v) => v.id === current)) return current;
        return valid[0].id;
      });
    } catch (err) {
      console.error("Could not load trip history", err);
    }
  }, []);

  useEffect(() => {
    loadEntriesFromStorage();
  }, [loadEntriesFromStorage]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key === HISTORY_KEY) {
        loadEntriesFromStorage();
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [loadEntriesFromStorage]);

  const clearHistory = () => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(HISTORY_KEY);
    setEntries([]);
    setSelectedId(null);
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return entries;
    return entries.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        (item.description ?? "").toLowerCase().includes(term) ||
        (item.category ?? "").toLowerCase().includes(term)
    );
  }, [entries, search]);

  useEffect(() => {
    if (!filtered.length) return;
    const exists = filtered.some((item) => item.id === selectedId);
    if (!exists) setSelectedId(filtered[0].id);
  }, [filtered, selectedId]);

  const selectedEntry = useMemo(() => {
    if (!filtered.length) return null;
    return filtered.find((item) => item.id === selectedId) ?? filtered[0];
  }, [filtered, selectedId]);

  return (
    <div className="min-h-[calc(100vh-80px)] bg-neutral-50">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[360px,1fr] gap-4">
          <section className="bg-white border border-neutral-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 border-b border-neutral-200 space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search saved places"
                  className="w-full bg-transparent text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none"
                />
              </div>
              <div className="flex justify-end">
                <button
                  onClick={clearHistory}
                  disabled={!entries.length}
                  className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear
                </button>
              </div>
            </div>

            <div className="divide-y divide-neutral-100">
              {filtered.length === 0 && (
                <div className="p-6 text-sm text-neutral-600 space-y-2">
                  <p className="font-semibold text-neutral-800">No saved trips yet.</p>
                  <p className="text-neutral-600">
                    Open the <Link href="/map" className="text-[#0A67C2] font-semibold">map</Link> and tap Directions on a place
                    to start building your history.
                  </p>
                </div>
              )}

              {filtered.map((item) => (
                <button
                  key={item.id}
                  className={`w-full text-left p-4 transition flex gap-3 ${
                    item.id === selectedId ? "bg-neutral-50 border-l-4 border-l-[#BA0C2F]" : "hover:bg-neutral-50"
                  }`}
                  onClick={() => setSelectedId(item.id)}
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <Clock3 className="w-4 h-4 text-[#BA0C2F]" />
                      {formatRelativeTime(item.savedAt)}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-neutral-900">{item.name}</span>
                      {item.category && (
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#BA0C2F] bg-[#BA0C2F]/10 px-2 py-0.5 rounded-full">
                          {item.category}
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-sm text-neutral-600 leading-relaxed line-clamp-2">{item.description}</p>
                    )}
                  </div>

                  <div className="flex flex-col items-end justify-between text-right text-xs text-neutral-500">
                    <span>{formatDateTime(item.savedAt)}</span>
                    <div className="flex items-center gap-1 text-[11px] text-neutral-600">
                      <MapPin className="w-3 h-3 text-[#BA0C2F]" />
                      {item.latitude.toFixed(3)}, {item.longitude.toFixed(3)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="bg-white border border-neutral-200 rounded-2xl shadow-sm p-4 lg:p-6 flex flex-col gap-4">
            {!selectedEntry ? (
              <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-center gap-3 text-neutral-600">
                <div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-[#BA0C2F]" />
                </div>
                <div className="text-lg font-semibold text-neutral-800">Nothing selected</div>
                <p className="text-sm text-neutral-600">Choose a saved trip on the left to see details and reopen directions.</p>
                <Link
                  href="/map"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A67C2] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
                >
                  Back to map
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-full h-40 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200">
                  <PlaceMiniMap lat={selectedEntry.latitude} lon={selectedEntry.longitude} name={selectedEntry.name} />
                </div>

                <div className="flex flex-col gap-4 lg:flex-row">
                  <div className="w-full lg:w-48">
                    <div className="aspect-[4/5] w-full rounded-xl overflow-hidden bg-neutral-100">
                      <Image
                        src={selectedEntry.imageUrl || "/placeholder.png"}
                        alt={selectedEntry.name}
                        width={320}
                        height={400}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                    </div>
                  </div>

                  <div className="flex-1 space-y-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wide text-[#BA0C2F] font-semibold">
                        <span>{selectedEntry.category || "UGA place"}</span>
                        <span className="text-neutral-500 normal-case">
                          Saved {formatDateTime(selectedEntry.savedAt)}
                        </span>
                      </div>
                      <h2 className="text-2xl font-semibold text-neutral-900">{selectedEntry.name}</h2>
                      {selectedEntry.description && (
                        <p className="text-sm text-neutral-700 leading-relaxed">{selectedEntry.description}</p>
                      )}
                      {selectedEntry.hours && (
                        <div className="text-sm text-neutral-700 font-medium">Hours: {selectedEntry.hours}</div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-700">
                        <MapPin className="w-4 h-4 text-[#BA0C2F]" />
                        <span>
                          {selectedEntry.latitude.toFixed(5)}, {selectedEntry.longitude.toFixed(5)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                          `${selectedEntry.latitude},${selectedEntry.longitude}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A67C2] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
                      >
                        Open directions
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <Link
                        href="/map"
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-200 px-4 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
                      >
                        Back to map
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
