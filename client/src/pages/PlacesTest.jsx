import { useEffect, useMemo, useRef, useState } from "react";
import { APIProvider, AdvancedMarker, Map, Pin, useMap } from "@vis.gl/react-google-maps";
import { LuChevronDown, LuChevronUp, LuClock, LuFuel, LuLocateFixed } from "react-icons/lu";
import PlugBadge from "../components/ui/PlugBadge";
import useLiveLocation from "../hooks/useLiveLocation";
import { distanceKm } from "../utils/stations";

const API = import.meta.env.VITE_API_BASE;
const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;
const PHNOM_PENH = { lat: 11.5564, lng: 104.9282 };
const CAMBODIA_CENTER = { lat: 12.6, lng: 104.9 };
const BOUNDS = { south: 10.3, north: 14.8, west: 102.3, east: 107.7 };
const inCambodia = (p) => p.lat >= BOUNDS.south && p.lat <= BOUNDS.north && p.lng >= BOUNDS.west && p.lng <= BOUNDS.east;
const TYPES = [
  { label: "Gas stations", type: "gas_station", color: "#E08A12" },
  { label: "EV chargers", type: "electric_vehicle_charging_station", color: "#3DA398" },
];
const KIND = Object.fromEntries(TYPES.map((t) => [t.type, t]));

// same chip look as the main app's FilterBar
const chip = (active) =>
  `shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
    active ? "border-primary bg-primary font-semibold text-ink" : "border-line bg-white text-ink hover:border-primary"
  }`;

const connectorName = (t = "") => t.replace("EV_CONNECTOR_TYPE_", "").replaceAll("_", " ");
const connectorsOf = (p) => (p.evChargeOptions?.connectorAggregation || []).map((c) => c.type);
const jsonGet = async (url) => {
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || data.error || `HTTP ${res.status}`);
  return data;
};

function PanTo({ place }) {
  const map = useMap();
  useEffect(() => {
    if (map && place) map.panTo({ lat: place.location.latitude, lng: place.location.longitude });
  }, [map, place]);
  return null;
}

// pans to the user's first position fix, once
function FlyToMe({ me }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (!map || !me || done.current || !inCambodia(me)) return;
    done.current = true;
    map.panTo(me);
    map.setZoom(14);
  }, [map, me]);
  return null;
}

const STATUS_TEXT = {
  locating: "Finding your location…",
  tracking: "Tracking your location live",
  denied: "Location is blocked in your browser",
  unavailable: "Your location is unavailable",
};

function DetailsCard({ place }) {
  const hours = place.regularOpeningHours;
  const connectors = place.evChargeOptions?.connectorAggregation || [];
  const { latitude, longitude } = place.location;
  return (
    <div className="border-b border-line bg-white">
      <div className="px-4 pb-3 pt-4">
        <h2 className="m-0 text-base font-bold leading-snug">{place.displayName?.text || "(no name)"}</h2>
        <div className="mt-2 text-[13px] text-muted">
          <p className="flex items-center gap-1.5">
            <LuClock size={14} aria-hidden="true" />
            {hours ? (hours.openNow ? "Open now" : "Closed now") : "Hours not returned"}
          </p>
          {hours?.weekdayDescriptions && (
            <ul className="mt-1 space-y-0.5 pl-5">{hours.weekdayDescriptions.map((d) => <li key={d}>{d}</li>)}</ul>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {connectors.length ? (
            connectors.map((c) => (
              <span key={c.type} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-semibold">
                <PlugBadge color="#3DA398" size="xs" />
                {connectorName(c.type)} x{c.count}{c.maxChargeRateKw ? ` · ${c.maxChargeRateKw} kW` : ""}
              </span>
            ))
          ) : (
            <span className="text-xs text-muted">No charger info returned</span>
          )}
        </div>
      </div>
      <div className="border-t border-line bg-paper px-4 py-3">
        <a
          target="_blank"
          rel="noreferrer"
          href={`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`}
          className="block rounded-xl bg-primary px-3 py-2 text-center text-sm font-semibold text-ink no-underline transition hover:brightness-95"
        >
          Get directions
        </a>
      </div>
    </div>
  );
}

export default function PlacesTest() {
  const location = useLiveLocation();
  const me = useMemo(() => (location.pos ? { lat: location.pos[0], lng: location.pos[1] } : null), [location.pos]);
  const origin = me && inCambodia(me) ? me : PHNOM_PENH;
  const [data, setData] = useState({}); // type -> { places, calls, failedCalls }
  const [enabled, setEnabled] = useState(TYPES.map((t) => t.type));
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [connector, setConnector] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [details, setDetails] = useState({});
  const [showJson, setShowJson] = useState(false);
  const loading = Object.keys(data).length < TYPES.length && !error;

  // both types load on page open; the server scans all of Cambodia and caches the result
  useEffect(() => {
    TYPES.forEach((t) =>
      jsonGet(`${API}/api/test/cambodia?type=${t.type}`)
        .then((d) => setData((prev) => ({ ...prev, [t.type]: d })))
        .catch((e) => setError(e.message)),
    );
  }, []);

  const places = useMemo(
    () =>
      TYPES.flatMap((t) => (data[t.type]?.places || []).map((p) => ({ ...p, kind: t.type })))
        .map((p) => ({ ...p, distanceKm: distanceKm([origin.lat, origin.lng], [p.location.latitude, p.location.longitude]) }))
        .sort((a, b) => a.distanceKm - b.distanceKm),
    [data, origin.lat, origin.lng],
  );
  const connectorOptions = useMemo(() => [...new Set(places.flatMap(connectorsOf))], [places]);
  const shown = places.filter(
    (p) =>
      enabled.includes(p.kind) &&
      (p.displayName?.text || "").toLowerCase().includes(query.trim().toLowerCase()) &&
      (!onlyOpen || p.regularOpeningHours?.openNow) &&
      (!connector || connectorsOf(p).includes(connector)),
  );
  const selected = places.find((p) => p.id === selectedId);
  const selectedFull = selected && { ...selected, ...details[selected.id] };
  const toggleType = (t) => setEnabled((e) => (e.includes(t) ? e.filter((x) => x !== t) : [...e, t]));

  async function select(p) {
    setSelectedId(p.id);
    if (details[p.id]) return;
    try {
      const d = await jsonGet(`${API}/api/test/details/${p.id}`);
      setDetails((prev) => ({ ...prev, [p.id]: d }));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper font-instrumentsans text-ink">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-white px-4">
        <img src="/ppi-logo.png" alt="PPI" className="h-7" />
        <span className="text-sm font-medium text-muted">Google Places test</span>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,40%)_minmax(0,1fr)] md:grid-cols-[clamp(340px,36%,520px)_1fr] md:grid-rows-1">
        <div className="relative isolate min-h-0 md:col-start-2">
          {MAPS_KEY ? (
            <APIProvider apiKey={MAPS_KEY}>
              <Map defaultCenter={CAMBODIA_CENTER} defaultZoom={7} restriction={{ latLngBounds: { north: BOUNDS.north, south: BOUNDS.south, east: BOUNDS.east, west: BOUNDS.west } }} mapId="DEMO_MAP_ID" gestureHandling="greedy" className="absolute inset-0">
                {shown.map((p) => (
                  <AdvancedMarker
                    key={p.id}
                    position={{ lat: p.location.latitude, lng: p.location.longitude }}
                    zIndex={p.id === selectedId ? 10 : 1}
                    onClick={() => select(p)}
                  >
                    <Pin
                      background={p.id === selectedId ? "#5B4FD6" : KIND[p.kind].color}
                      borderColor="#17231F"
                      glyphColor="#F6F7F3"
                      scale={p.id === selectedId ? 1.4 : 1}
                    />
                  </AdvancedMarker>
                ))}
                {me && (
                  <AdvancedMarker position={me} zIndex={20}>
                    <span className="block h-4 w-4 rounded-full border-2 border-white bg-[#2F80ED] shadow-[0_0_0_6px_rgba(47,128,237,0.25)]" />
                  </AdvancedMarker>
                )}
                <FlyToMe me={me} />
                <PanTo place={selected} />
              </Map>
            </APIProvider>
          ) : (
            <p className="p-6 text-sm text-muted">Add VITE_GOOGLE_MAPS_KEY to client/.env and restart the dev server.</p>
          )}
        </div>

        <div className="flex min-h-0 flex-col border-t border-line bg-white md:col-start-1 md:row-start-1 md:border-r md:border-t-0">
          <section className="space-y-2.5 border-b border-line p-3 md:space-y-3 md:p-4">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name"
              aria-label="Search by name"
              className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm placeholder:text-muted"
            />
            <div className="-mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
              {TYPES.map((t) => (
                <button key={t.type} onClick={() => toggleType(t.type)} aria-pressed={enabled.includes(t.type)} className={`${chip(enabled.includes(t.type))} flex items-center gap-1.5`}>
                  <LuFuel size={14} aria-hidden="true" />
                  {t.label}
                </button>
              ))}
              <button onClick={() => setOnlyOpen(!onlyOpen)} className={chip(onlyOpen)} aria-pressed={onlyOpen}>
                Open now
              </button>
              {connectorOptions.map((c) => (
                <button key={c} onClick={() => setConnector(connector === c ? "" : c)} className={chip(connector === c)}>
                  {connectorName(c)}
                </button>
              ))}
            </div>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <LuLocateFixed size={14} aria-hidden="true" />
              {STATUS_TEXT[location.status]}
              {location.accuracy != null && ` (±${Math.round(location.accuracy)} m)`}
              {(location.status === "denied" || location.status === "unavailable") && (
                <button onClick={location.retry} className="font-semibold text-primaryDark">Try again</button>
              )}
            </p>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          </section>

          <p className="border-b border-line bg-paper px-4 py-2 text-xs font-medium text-muted">
            {loading
              ? "Scanning Cambodia… the first load can take a while"
              : `${places.length} from Google · ${shown.length} shown`}
          </p>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {selectedFull && <DetailsCard place={selectedFull} />}
            <ul className="divide-y divide-line">
              {!loading && shown.length === 0 && <li className="p-6 text-sm text-muted">No places match. Clear a filter or search.</li>}
              {shown.map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => select(p)}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-paper ${p.id === selectedId ? "bg-primaryTint" : ""}`}
                  >
                    <PlugBadge color={KIND[p.kind].color} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.displayName?.text || "(no name)"}</span>
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        <LuClock size={12} aria-hidden="true" />
                        {p.regularOpeningHours ? (p.regularOpeningHours.openNow ? "Open now" : "Closed now") : "Hours unknown"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-primaryDark">{p.distanceKm.toFixed(1)} km</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t border-line">
              <button
                onClick={() => setShowJson(!showJson)}
                aria-expanded={showJson}
                className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold"
              >
                Raw JSON
                {showJson ? <LuChevronUp size={16} aria-hidden="true" /> : <LuChevronDown size={16} aria-hidden="true" />}
              </button>
              {showJson && (
                <pre className="max-h-96 overflow-auto border-t border-line bg-paper p-3 text-xs">
                  {JSON.stringify((selected && details[selected.id]) || data, null, 2) || "Nothing loaded yet"}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
