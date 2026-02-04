"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { Heart, MapPin, Plus, Pencil, Trash2 } from "lucide-react";

const UGABusMap = dynamic(() => import("@/components/map"), { ssr: false });

type Place = {
  id: string | number;
  name: string;
  description: string;
  hours?: string;
  imageUrl?: string;
  category?: string;
  latitude: number;
  longitude: number;
};

type ModalMode = "add" | "edit" | null;

const makeId = () => Math.random().toString(36).slice(2, 8);
const DEFAULT_CENTER = { lat: 33.9519, lon: -83.3576 };

const getImageForPlace = (name: string, category?: string) => {
  const query = [name, category].filter(Boolean).join(" ").trim() || "university campus";
  return `https://source.unsplash.com/640x360/?${encodeURIComponent(query)}`;
};

const FALLBACK_PLACES: Place[] = [
  {
    id: "tate",
    name: "Tate Student Center",
    description: "Campus hub with food, study spaces, theater, and outdoor plaza.",
    hours: "Mon-Fri 7a-11p",
    imageUrl: getImageForPlace("Tate Student Center", "Student Center"),
    category: "Student Center",
    latitude: 33.9504,
    longitude: -83.3775,
  },
];

const HISTORY_KEY = "uga-trip-history";

const normalizePlace = (raw: any): Place | null => {
  const lat = Number(raw?.latitude ?? raw?.lat);
  const lon = Number(raw?.longitude ?? raw?.lng);
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null;

  return {
    id: raw?._id ?? raw?.id ?? makeId(),
    name: raw?.name ?? "Untitled place",
    description: raw?.description ?? raw?.type ?? "",
    hours: raw?.hours ?? "",
    imageUrl: raw?.imageUrl ?? raw?.image ?? getImageForPlace(raw?.name ?? "Campus place", raw?.category ?? raw?.type),
    category: raw?.category ?? raw?.type ?? "",
    latitude: lat,
    longitude: lon,
  };
};

const placeKey = (place: Place) => (place.id ?? place.name).toString();

const emptyForm = {
  name: "",
  description: "",
  hours: "",
  imageUrl: "",
  category: "",
  latitude: "",
  longitude: "",
};

const directionsUrl = (place: Place) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${place.latitude},${place.longitude}`)}`;

export default function MapPage() {
  const [places, setPlaces] = useState<Place[]>(FALLBACK_PLACES);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(placeKey(FALLBACK_PLACES[0]));
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showTraffic, setShowTraffic] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { status } = useSession();

  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const checkAuth = useCallback(() => {
    if (status === "authenticated") {
      setIsAuthenticated(true);
      return true;
    }

    if (typeof window === "undefined") return false;

    const hasStorageToken = () => {
      const localToken = window.localStorage.getItem("auth_token") ?? window.localStorage.getItem("uga-auth");
      const sessionToken = window.sessionStorage?.getItem("auth_token") ?? window.sessionStorage?.getItem("uga-auth");
      return Boolean(localToken || sessionToken);
    };

    const hasCookieToken = () => {
      const cookies = document.cookie || "";
      return /session-token|auth_token|uga-auth|next-auth/i.test(cookies);
    };

    const authed =
      hasStorageToken() ||
      hasCookieToken() ||
      Boolean((window as any).auth?.isAuthenticated) ||
      Boolean((window as any).__USER__);

    setIsAuthenticated(authed);
    return authed;
  }, [status]);

  const distanceFromAnchor = (p: Place) => {
    const anchor = userLocation ?? DEFAULT_CENTER;
    const dLat = p.latitude - anchor.lat;
    const dLon = p.longitude - anchor.lon;
    const dist = Math.sqrt(dLat * dLat + dLon * dLon);
    return Number.isNaN(dist) ? Number.POSITIVE_INFINITY : dist;
  };

  const sortPlaces = (list: Place[]) => [...list].sort((a, b) => distanceFromAnchor(a) - distanceFromAnchor(b));

  useEffect(() => {
    const loadPlaces = async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/places");
        if (!res.ok) throw new Error("Failed to load places");
        const data = await res.json();
        const mapped = sortPlaces((data.places ?? []).map(normalizePlace).filter(Boolean) as Place[]);
        if (mapped.length) {
          setPlaces(mapped);
          setSelectedPlaceId(placeKey(mapped[0]));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadPlaces();
  }, []);

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    return sortPlaces(places)
      .filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          (p.category ?? "").toLowerCase().includes(term)
      )
      .filter((p) => !showFavoritesOnly || favorites[placeKey(p)])
      .map((p) => ({ ...p, id: placeKey(p) }));
  }, [places, search, showFavoritesOnly, favorites]);

  const selectedId = selectedPlaceId.toString();

  const selectedPlace = useMemo(() => {
    if (!filtered.length) return undefined;
    const selected = filtered.find((p) => placeKey(p) === selectedId);
    return selected ?? filtered[0];
  }, [filtered, selectedId]);

  const selectedKey = selectedPlace ? placeKey(selectedPlace) : "";

  const selectedIndex = useMemo(() => {
    if (!selectedPlace) return -1;
    return filtered.findIndex((p) => placeKey(p) === placeKey(selectedPlace));
  }, [filtered, selectedPlace]);

  useEffect(() => {
    if (!filtered.length) return;
    const exists = filtered.some((p) => placeKey(p) === selectedId);
    if (!exists) {
      setSelectedPlaceId(placeKey(filtered[0]));
    }
  }, [filtered, selectedId]);

  useEffect(() => {
    setImgError(false);
  }, [selectedPlaceId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("uga-place-favorites");
    if (saved) {
      try {
        setFavorites(JSON.parse(saved));
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("uga-place-favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    checkAuth();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "auth_token" || e.key === "uga-auth") {
        checkAuth();
      }
    };
    const handleFocus = () => checkAuth();

    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
    };
  }, [checkAuth]);

  const saveTripToHistory = (place: Place) => {
    if (typeof window === "undefined") return;
    try {
      const entry = {
        id: `${Date.now()}-${placeKey(place)}`,
        placeId: placeKey(place),
        name: place.name,
        description: place.description ?? "",
        category: place.category ?? "",
        imageUrl: place.imageUrl ?? "",
        hours: place.hours ?? "",
        latitude: place.latitude,
        longitude: place.longitude,
        savedAt: Date.now(),
      };

      const existingRaw = window.localStorage.getItem(HISTORY_KEY);
      const parsed = existingRaw ? JSON.parse(existingRaw) : [];
      const existing: Array<typeof entry> = Array.isArray(parsed) ? parsed : [];
      const next = [entry, ...existing].slice(0, 50);
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch (err) {
      console.error("Could not save trip history", err);
    }
  };

  const toggleFavorite = (id: string | number | undefined) => {
    if (!id) return;
    const key = id.toString();
    setFavorites((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openAddModal = () => {
    if (!checkAuth()) {
      alert("You must be signed in to add places.");
      return;
    }
    setModalMode("add");
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  const openEditModal = () => {
    if (!selectedPlace) return;
    if (!checkAuth()) {
      alert("You must be signed in to update places.");
      return;
    }
    setModalMode("edit");
    const key = placeKey(selectedPlace);
    setEditingId(key);
    setForm({
      name: selectedPlace.name,
      description: selectedPlace.description,
      hours: selectedPlace.hours ?? "",
      imageUrl: selectedPlace.imageUrl ?? "",
      category: selectedPlace.category ?? "",
      latitude: selectedPlace.latitude.toString(),
      longitude: selectedPlace.longitude.toString(),
    });
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  const handleSavePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkAuth()) {
      alert("You must be signed in to save places.");
      return;
    }
    const payload = {
      name: form.name,
      description: form.description,
      hours: form.hours,
      imageUrl: form.imageUrl,
      category: form.category,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
    };

    if (modalMode === "edit" && editingId) {
      try {
        const res = await fetch(`/api/places/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = res.ok ? await res.json() : null;
        const updated = normalizePlace(data?.place ?? { ...payload, id: editingId });
        if (updated) {
          setPlaces((prev) => sortPlaces(prev.map((p) => (placeKey(p) === editingId ? { ...p, ...updated } : p))));
          setSelectedPlaceId(placeKey(updated));
        }
      } catch (err) {
        console.error("Failed to update place", err);
      } finally {
        closeModal();
      }
      return;
    }

    try {
      const res = await fetch("/api/places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save place");
      const { place } = await res.json();
      const normalized = normalizePlace(place);

      if (normalized) {
        setPlaces((prev) => sortPlaces([...prev, normalized]));
        setSelectedPlaceId(placeKey(normalized));
      }
      closeModal();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setForm((prev) => ({
        ...prev,
        latitude: pos.coords.latitude.toFixed(6),
        longitude: pos.coords.longitude.toFixed(6),
      }));
      setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    });
  };

  const handleDeletePlace = async () => {
    if (modalMode !== "edit" || !editingId) return;
    if (!checkAuth()) {
      alert("You must be signed in to delete places.");
      return;
    }
    const ok = typeof window === "undefined" ? true : window.confirm("Delete this place? This cannot be undone.");
    if (!ok) return;

    try {
      await fetch(`/api/places/${editingId}`, { method: "DELETE" });
    } catch (err) {
      console.error("Failed to delete place", err);
    }

    setFavorites((prev) => {
      const next = { ...prev };
      delete next[editingId];
      return next;
    });

    setPlaces((prev) => {
      const filteredList = sortPlaces(prev.filter((p) => placeKey(p) !== editingId));
      const nextSelected = filteredList[0] ? placeKey(filteredList[0]) : "";
      setSelectedPlaceId(nextSelected);
      return filteredList;
    });

    closeModal();
  };

  const modalTitle = modalMode === "edit" ? "Update place" : "Add a Place";
  const modalCta = modalMode === "edit" ? "Update" : "Save place";

  useEffect(() => {
    setPlaces((prev) => sortPlaces(prev));
  }, [userLocation]);

  const handleUserLocation = useCallback((loc: unknown) => {
    if (Array.isArray(loc) && loc.length >= 2) {
      setUserLocation({ lat: loc[0], lon: loc[1] });
      return;
    }
    if (typeof loc === "object" && loc) {
      const anyLoc = loc as { lat?: number; lng?: number; lon?: number };
      if (typeof anyLoc.lat === "number" && (typeof anyLoc.lng === "number" || typeof anyLoc.lon === "number")) {
        setUserLocation({ lat: anyLoc.lat, lon: (anyLoc.lng ?? anyLoc.lon) as number });
      }
    }
  }, []);

  return (
    <>
      {modalMode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
          <div className="bg-white w-[420px] p-6 rounded-xl shadow-2xl text-neutral-900 relative">
            <h2 className="text-xl font-semibold mb-4">{modalTitle}</h2>

            <form onSubmit={handleSavePlace} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input
                  type="text"
                  className="w-full border border-neutral-300 rounded-lg px-3 py-2 focus:outline-none"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  className="w-full border border-neutral-300 rounded-lg px-3 py-2 focus:outline-none"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Hours</label>
                  <input
                    type="text"
                    className="w-full border border-neutral-300 rounded-lg px-3 py-2 focus:outline-none"
                    placeholder="e.g. Mon-Fri 7a-11p"
                    value={form.hours}
                    onChange={(e) => setForm((prev) => ({ ...prev, hours: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <input
                    type="text"
                    className="w-full border border-neutral-300 rounded-lg px-3 py-2 focus:outline-none"
                    placeholder="Library, Dining, Gym..."
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Image URL</label>
                <input
                  type="url"
                  className="w-full border border-neutral-300 rounded-lg px-3 py-2 focus:outline-none"
                  placeholder="https://..."
                  value={form.imageUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-sm font-medium mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    className="w-full border border-neutral-300 rounded-lg px-3 py-2 focus:outline-none"
                    value={form.latitude}
                    onChange={(e) => setForm((prev) => ({ ...prev, latitude: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    className="w-full border border-neutral-300 rounded-lg px-3 py-2 focus:outline-none"
                    value={form.longitude}
                    onChange={(e) => setForm((prev) => ({ ...prev, longitude: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <button
                type="button"
                className="text-sm text-[#BA0C2F] font-semibold underline-offset-4 underline"
                onClick={handleUseCurrentLocation}
              >
                Use my current location
              </button>

              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  className="flex-1 py-2 bg-neutral-200 rounded-lg cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={`flex-1 py-2 rounded-lg cursor-pointer transition-opacity ${
                    isAuthenticated
                      ? "bg-[#BA0C2F] text-white hover:opacity-80"
                      : "bg-neutral-200 text-neutral-500 cursor-not-allowed"
                  }`}
                  disabled={!isAuthenticated}
                >
                  {modalCta}
                </button>
              </div>

              {modalMode === "edit" && (
                <button
                  type="button"
                  onClick={handleDeletePlace}
                  className={`flex items-center justify-center gap-2 text-sm font-semibold rounded-lg px-3 py-2 ${
                    isAuthenticated
                      ? "text-[#BA0C2F] border border-[#BA0C2F]/30 hover:bg-[#BA0C2F]/10"
                      : "text-neutral-500 border border-neutral-200/70 cursor-not-allowed"
                  }`}
                  disabled={!isAuthenticated}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete place
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      <main className="h-[calc(100vh-80px)] bg-neutral-50 text-neutral-900">
        <div className="max-w-7xl mx-auto h-full flex flex-col md:flex-row gap-4 p-4">
          <section className="w-full md:w-[320px] flex-shrink-0 h-full md:max-h-[calc(100vh-112px)]">
            <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 h-full overflow-hidden flex flex-col">
              <div className="flex-1 bg-[#4A443D] text-white flex flex-col overflow-hidden">
                <div className="p-4 space-y-3 border-b border-white/10">
                  <div className="flex items-center gap-2 bg-white/10 px-3 py-2 rounded-lg">
                    <MapPin className="w-4 h-4 text-white/80" />
                    <input
                      type="text"
                      placeholder="Search places"
                      className="bg-transparent w-full focus:outline-none placeholder-white/70 text-sm"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>

                  <button
                    onClick={openAddModal}
                    className={`inline-flex items-center gap-2 text-sm font-semibold px-3 py-2 rounded-lg transition ${
                      isAuthenticated
                        ? "bg-white/10 hover:bg-white/20"
                        : "bg-white/5 opacity-60 cursor-not-allowed"
                    }`}
                    disabled={!isAuthenticated}
                  >
                    <Plus className="w-4 h-4" />
                    Add place
                  </button>

                  <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-3 py-2">
                    <span className="text-sm font-semibold text-white">Favorites only</span>
                    <button
                      type="button"
                      onClick={() => setShowFavoritesOnly((prev) => !prev)}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                        showFavoritesOnly ? "bg-[#BA0C2F]" : "bg-white/30"
                      }`}
                      aria-pressed={showFavoritesOnly}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                          showFavoritesOnly ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-3 py-2">
                    <span className="text-sm font-semibold text-white">Traffic layer</span>
                    <button
                      type="button"
                      onClick={() => setShowTraffic((prev) => !prev)}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                        showTraffic ? "bg-[#0A67C2]" : "bg-white/30"
                      }`}
                      aria-pressed={showTraffic}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                          showTraffic ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-hide">
                  {loading && <div className="text-sm text-white/80">Loading places...</div>}

                  {!loading &&
                    filtered
                      .slice(0, selectedIndex > -1 ? selectedIndex : filtered.length)
                      .map((item) => (
                        <button
                          key={placeKey(item)}
                          onClick={() => setSelectedPlaceId(placeKey(item))}
                          className="w-full bg-black/20 p-4 rounded-xl hover:bg-black/40 transition cursor-pointer text-left"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-semibold">{item.name}</h3>
                              <p className="text-sm text-white/70 leading-relaxed">{item.description}</p>
                            </div>
                            {favorites[placeKey(item)] && (
                              <Heart className="w-4 h-4 text-[#BA0C2F] fill-[#BA0C2F]" />
                            )}
                          </div>
                        </button>
                      ))}

                  {selectedPlace && (
                    <div className="bg-white text-black rounded-xl shadow-sm">
                      <button className="text-left w-full p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold">{selectedPlace.name}</h3>
                          {favorites[placeKey(selectedPlace)] && (
                            <Heart className="w-4 h-4 text-[#BA0C2F] fill-[#BA0C2F]" />
                          )}
                        </div>
                        <p className="text-sm text-black/65 line-clamp-2">{selectedPlace.description}</p>
                      </button>
                    </div>
                  )}

                  {!loading &&
                    selectedIndex > -1 &&
                    filtered.slice(selectedIndex + 1).map((item) => (
                      <button
                        key={placeKey(item)}
                        onClick={() => setSelectedPlaceId(placeKey(item))}
                        className="w-full bg-black/20 p-4 rounded-xl hover:bg-black/40 transition cursor-pointer text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold">{item.name}</h3>
                            <p className="text-sm text-white/70 leading-relaxed">{item.description}</p>
                          </div>
                          {favorites[placeKey(item)] && (
                            <Heart className="w-4 h-4 text-[#BA0C2F] fill-[#BA0C2F]" />
                          )}
                        </div>
                      </button>
                    ))}

                  {!loading && !filtered.length && (
                    <div className="text-sm text-white/80">No places match that search.</div>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="flex-1 flex flex-col gap-4">
            {selectedPlace && (
              <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-4 flex flex-col md:flex-row gap-4">
                <div className="w-full md:w-56 h-40 rounded-xl overflow-hidden bg-neutral-100 flex-shrink-0">
                  {(() => {
                    const src =
                      !imgError && selectedPlace.imageUrl?.trim()
                        ? selectedPlace.imageUrl
                        : "/placeholder.png";
                    return (
                      <Image
                        src={src}
                        alt={selectedPlace.name}
                        width={320}
                        height={200}
                        className="w-full h-full object-cover"
                        unoptimized
                        onError={() => setImgError(true)}
                      />
                    );
                  })()}
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-[#BA0C2F] font-semibold">
                    {selectedPlace.category ?? "UGA Spot"}
                  </div>
                  <h2 className="text-xl font-semibold">{selectedPlace.name}</h2>
                  <p className="text-sm text-neutral-700 leading-relaxed">{selectedPlace.description}</p>
                  {selectedPlace.hours && (
                    <div className="text-sm text-neutral-700 font-medium">Hours: {selectedPlace.hours}</div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <a
                      href={directionsUrl(selectedPlace)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center rounded-lg bg-[#0A67C2] px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90"
                      onClick={() => saveTripToHistory(selectedPlace)}
                    >
                      Directions
                    </a>
                    <button
                      onClick={() => toggleFavorite(selectedKey)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
                    >
                      <Heart
                        className={`w-4 h-4 ${favorites[selectedKey] ? "text-[#BA0C2F] fill-[#BA0C2F]" : "text-neutral-500"}`}
                      />
                      {favorites[selectedKey] ? "Favorited" : "Favorite"}
                    </button>
                    <button
                      onClick={openEditModal}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                        isAuthenticated
                          ? "text-neutral-800 border-neutral-200 hover:bg-neutral-100"
                          : "text-neutral-500 border-neutral-200/70 cursor-not-allowed"
                      }`}
                      disabled={!isAuthenticated}
                    >
                      <Pencil className="w-4 h-4" />
                      Update place
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="w-full aspect-square md:flex-1 md:aspect-auto min-h-[320px] rounded-2xl overflow-hidden border border-neutral-200 shadow-sm relative">
              <UGABusMap
                places={places}
                selectedPlaceId={selectedPlaceId}
                onSelectPlace={(id) => setSelectedPlaceId(id.toString())}
                showTraffic={showTraffic}
                onUserLocation={handleUserLocation}
              />
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
