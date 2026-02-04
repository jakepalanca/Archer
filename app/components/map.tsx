"use client";

import { useCallback, useEffect, useMemo, useState, Fragment } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  Polyline,
  TileLayer,
  useMap,
  ZoomControl,
} from "react-leaflet";
import L, { LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";

type PlacePoint = {
  _id?: string;
  id?: string | number;
  name: string;
  description?: string;
  hours?: string;
  imageUrl?: string;
  category?: string;
  latitude: number;
  longitude: number;
};

type RoutePoint = { lat: string; lng: string };
type RouteShape = RoutePoint[][];
type BusesResponse = {
  buses: {
    [key: string]: Array<{ busId: number; latitude: number; longitude: number }>;
  };
};

type StopPoint = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
};

type Props = {
  places: PlacePoint[];
  selectedPlaceId?: string | number;
  onSelectPlace?: (id: string | number) => void;
  showTraffic?: boolean;
  onUserLocation?: (loc: LatLngExpression) => void;
};

const ROUTE_COLORS = ["#BA0C2F", "#C75600", "#D68B00", "#009977", "#0A67C2", "#5C3D99", "#D64F8D", "#666666"];
const DEFAULT_CENTER: LatLngExpression = [33.9519, -83.3576];

function FocusOnPlace({ place }: { place: PlacePoint | undefined }) {
  const map = useMap();

  useEffect(() => {
    if (!place) return;
    map.flyTo([place.latitude, place.longitude], 16, { duration: 0.75 });
  }, [place, map]);

  return null;
}

function UserMarker({ onLocate }: { onLocate?: (loc: LatLngExpression) => void }) {
  const map = useMap();
  const [position, setPosition] = useState<LatLngExpression | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const loc: LatLngExpression = [pos.coords.latitude, pos.coords.longitude];
        setPosition(loc);
        onLocate?.(loc);
      },
      (err) => console.error("Location error:", err),
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [map, onLocate]);

  if (!position) return null;

  return (
    <Marker
      position={position}
      icon={L.icon({
        iconUrl: "https://cdn-icons-png.flaticon.com/512/1077/1077012.png",
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      })}
    >
      <Popup>You are here</Popup>
    </Marker>
  );
}

export default function UGABusMap({ places, selectedPlaceId, onSelectPlace, showTraffic = false, onUserLocation }: Props) {
  const [isMounted, setIsMounted] = useState(false);
  const [routeSegments, setRouteSegments] = useState<LatLngExpression[][]>([]);
  const [stops, setStops] = useState<StopPoint[]>([]);
  const [buses, setBuses] = useState<Array<{ id: number; latitude: number; longitude: number }>>([]);
  const [userLoc, setUserLoc] = useState<LatLngExpression | null>(null);
  const handleLocate = useCallback(
    (loc: LatLngExpression) => {
      setUserLoc(loc);
      onUserLocation?.(loc);
    },
    [onUserLocation]
  );

  const selectedPlace = useMemo(
    () =>
      places.find((p) => {
        const pid = p._id ?? p.id;
        return pid !== undefined && pid?.toString() === selectedPlaceId?.toString();
      }),
    [places, selectedPlaceId]
  );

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

  const placeIconActive = useMemo(
    () =>
      L.icon({
        iconUrl:
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='46' height='60' viewBox='0 0 42 56' fill='none'><path d='M21 56C21 56 42 35.4 42 21C42 9.4 32.6 0 21 0C9.4 0 0 9.4 0 21C0 35.4 21 56 21 56Z' fill='%230A67C2'/><circle cx='21' cy='21' r='9.5' fill='white' stroke='%230A67C2' stroke-width='3'/></svg>",
        iconSize: [32, 42],
        iconAnchor: [16, 42],
      }),
    []
  );

  const busIcon = useMemo(
    () =>
      L.icon({
        iconUrl:
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 24 24' fill='none' stroke='%23BA0C2F' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'><rect x='3' y='3' width='18' height='14' rx='2' fill='white'/><path d='M3 9h18' /><path d='M6 3v-1.5h12V3' /><circle cx='8' cy='18.5' r='2'/><circle cx='16' cy='18.5' r='2'/></svg>",
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      }),
    []
  );

  const stopIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: `<span style="
                    display:inline-block;
                    width:12px;
                    height:12px;
                    border-radius:50%;
                    background:#1f2937;
                    box-shadow:0 0 0 3px rgba(186,12,47,0.25);
                "></span>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      }),
    []
  );

  useEffect(() => {
    const loadRoutesAndStops = async () => {
      try {
        const res = await fetch("/api/routes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ systemID: 3994 }),
        });

        const data = await res.json();
        const points: Record<string, RouteShape> = data.routePoints ?? {};
        const allSegments: LatLngExpression[][] = [];

        Object.values(points).forEach((shape) => {
          shape.forEach((segment) => {
            const coords = segment
              .map((p) => [parseFloat(p.lat), parseFloat(p.lng)] as LatLngExpression)
              .filter((p) => !Number.isNaN(p[0]) && !Number.isNaN(p[1]));
            if (coords.length > 1) allSegments.push(coords);
          });
        });

        const stopDetails = data.stopDetails ?? data.stops ?? [];
        const stopsParsed: StopPoint[] = Object.values(stopDetails).map((s: any, idx: number) => ({
          id: (s.stopId ?? s.stop_id ?? s.id ?? idx).toString(),
          name: s.name ?? s.stopName ?? `Stop ${idx + 1}`,
          latitude: parseFloat(s.lat ?? s.latitude ?? s.Latitude ?? s.latititude ?? s.Lat),
          longitude: parseFloat(s.lng ?? s.longitude ?? s.Longitude ?? s.lon ?? s.Lon),
        }));

        setRouteSegments(allSegments);
        setStops(stopsParsed.filter((s) => !Number.isNaN(s.latitude) && !Number.isNaN(s.longitude)));
      } catch (err) {
        console.error("Error loading routes:", err);
      }
    };

    if (isMounted) {
      loadRoutesAndStops();
    }
  }, [isMounted]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || typeof window === "undefined") return;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });
  }, [isMounted]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;

    const loadBuses = async () => {
      try {
        const res = await fetch("/api/buses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ systemID: 3994 }),
        });

        const data: BusesResponse = await res.json();
        const parsed: Array<{ id: number; latitude: number; longitude: number }> = [];

        Object.values(data.buses).forEach((entries) => {
          const first = entries?.[0];
          if (!first) return;
          parsed.push({ id: first.busId, latitude: first.latitude, longitude: first.longitude });
        });

        setBuses(parsed);
      } catch (err) {
        console.error("Error loading buses:", err);
      }
    };

    if (!isMounted) return;

    loadBuses();
    timer = setInterval(loadBuses, 10000);

    return () => clearInterval(timer);
  }, [isMounted]);

  if (!isMounted || typeof window === "undefined") {
    return <div className="h-full w-full rounded-2xl bg-neutral-100" />;
  }

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={selectedPlace ? [selectedPlace.latitude, selectedPlace.longitude] : DEFAULT_CENTER}
        zoom={14}
        zoomControl={false}
        className="z-0"
        style={{ height: "100%", width: "100%", borderRadius: "16px" }}
      >
        <TileLayer
          url="https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://stadiamaps.com/">Stadia Maps</a>'
        />

        {showTraffic && (
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            opacity={0.45}
          />
        )}

        <ZoomControl position="topright" />

        {routeSegments.map((segment, idx) => (
          <Fragment key={`route-${idx}-${segment.length}`}>
            <Polyline
              positions={segment}
              pathOptions={{
                color: "#ffffff",
                weight: 8,
                opacity: 0.5,
              }}
            />
            <Polyline
              positions={segment}
              pathOptions={{
                color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
                weight: 5,
                opacity: 0.9,
                lineJoin: "round",
              }}
            />
          </Fragment>
        ))}

        {stops.map((stop) => (
          <Marker key={stop.id} position={[stop.latitude, stop.longitude]} icon={stopIcon}>
            <Popup>
              <div className="text-sm font-semibold text-neutral-800">{stop.name}</div>
              <div className="text-xs text-neutral-600">UGA stop</div>
            </Popup>
          </Marker>
        ))}

        {places
          .filter((place) => Number.isFinite(place.latitude) && Number.isFinite(place.longitude))
          .map((place) => {
          const pid = place._id ?? place.id ?? place.name;
          const isSelected = pid?.toString() === selectedPlaceId?.toString();
          return (
            <Marker
              key={pid}
              position={[place.latitude, place.longitude]}
              icon={isSelected ? placeIconActive : placeIcon}
              eventHandlers={{
                click: () => onSelectPlace?.(pid),
              }}
            >
              <Popup>
                <div className="space-y-2 text-neutral-800">
                  {place.imageUrl?.trim() && (
                    <div className="h-24 w-40 rounded-lg overflow-hidden bg-neutral-100">
                      <img
                        src={place.imageUrl}
                        alt={place.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className="font-semibold">{place.name}</div>
                  {place.category && <div className="text-xs text-neutral-600">{place.category}</div>}
                  {place.hours && <div className="text-xs text-neutral-700">Hours: {place.hours}</div>}
                  {place.description && <div className="text-xs text-neutral-700">{place.description}</div>}
                </div>
              </Popup>
            </Marker>
          );
        }
        )}

        {buses
          .filter((bus) => Number.isFinite(bus.latitude) && Number.isFinite(bus.longitude))
          .map((bus) => (
          <Marker key={`bus-${bus.id}-${bus.latitude}-${bus.longitude}`} position={[bus.latitude, bus.longitude]} icon={busIcon}>
            <Popup>
              <div className="font-semibold text-neutral-800">Bus #{bus.id}</div>
              <div className="text-xs text-neutral-600">Live position</div>
            </Popup>
          </Marker>
        ))}

        <UserMarker onLocate={handleLocate} />
        <FocusOnPlace place={selectedPlace} />

        {userLoc && (
          <CircleMarker
            center={userLoc}
            radius={24}
            pathOptions={{ color: "#BA0C2F", fillOpacity: 0.08, weight: 1 }}
          />
        )}
      </MapContainer>

      <div className="absolute bottom-4 right-4 z-20 bg-white/90 backdrop-blur-md shadow-lg rounded-xl px-4 py-3 text-sm text-neutral-800">
        <div className="font-semibold">Live buses</div>
        <div className="text-xs text-neutral-600">{buses.length || "No"} active right now</div>
      </div>
    </div>
  );
}
