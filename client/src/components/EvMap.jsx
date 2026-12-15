import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Circle,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import FilterBar from "./FilterBar";
import StationClusters from "./StationClusters";
import StationList from "./StationList";
import StationPopup from "./StationPopup";
import { GAS_BRANDS, distanceKm, isOpen24h, stationColor } from "../utils/stations";

const REFRESH_NEARBY_KM = 0.2;
// south-west and north-east corners: Cambodia plus a margin, so the map can't be dragged off to the rest of the world
const CAMBODIA_BOUNDS = [
  [9.5, 101.8],
  [15.2, 108.3],
];
const NEARBY_COUNT = 10;

const youIcon = L.divIcon({
  className: "you-pin",
  html: '<span class="you-pulse"></span><span class="you-dot"></span>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

// teardrop pin with a lightning bolt, colored by plug type; icons are cached per color and size
const pinIcons = new Map();
const pinIcon = (color, big) => {
  const key = `${color}-${big}`;
  if (!pinIcons.has(key)) {
    const [w, h] = big ? [40, 50] : [32, 40];
    pinIcons.set(
      key,
      L.divIcon({
        className: "ev-pin",
        html: `<svg width="${w}" height="${h}" viewBox="0 0 32 40" aria-hidden="true">
          <path d="M16 1.5C7.8 1.5 1.5 7.9 1.5 15.8 1.5 26 16 38.5 16 38.5S30.5 26 30.5 15.8C30.5 7.9 24.2 1.5 16 1.5Z" fill="${color}" stroke="#17231F" stroke-opacity="0.35" stroke-width="1.5"/>
          <path d="M17.6 7 9.6 18.4h5.2L13.6 25.5l8.8-11.6h-5.3Z" fill="#F6F7F3"/>
        </svg>`,
        iconSize: [w, h],
        iconAnchor: [w / 2, h],
        popupAnchor: [0, -h + 6],
      }),
    );
  }
  return pinIcons.get(key);
};

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target, 15, { duration: 0.8 });
  }, [map, target]);
  return null;
}

// Leaflet does not notice when its container changes size (the phone bottom sheet opening or closing), so tell it
function ResizeWatcher() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

// keeps the live position on screen: pans only when the marker leaves the visible map
function KeepInView({ pos }) {
  const map = useMap();
  useEffect(() => {
    if (pos && !map.getBounds().pad(-0.15).contains(pos)) map.panTo(pos);
  }, [map, pos]);
  return null;
}

// memoized so typing in the search box or moving the live dot doesn't re-render every pin
const StationMarker = memo(function StationMarker({ station: s, selected, onPick, setRef }) {
  const position = useMemo(() => [s.latitude, s.longitude], [s.latitude, s.longitude]);
  const handlers = useMemo(() => ({ click: () => onPick(s) }), [onPick, s]);
  return (
    <Marker
      ref={(el) => setRef(s.id, el)}
      position={position}
      icon={pinIcon(stationColor(s), selected)}
      zIndexOffset={selected ? 500 : 0}
      keyboard={false}
      eventHandlers={handlers}
    >
      <Popup minWidth={260} maxWidth={260}>
        <StationPopup station={s} />
      </Popup>
    </Marker>
  );
});

// `location` is the live position ({ pos, accuracy, status, retry }) and `place` its name, both owned by the page
// shell so the navbar can show them too
export default function EvMap({ kind, onKind, stations: all, loadError, location, place }) {
  const [plug, setPlug] = useState(""); // EV: a plug type; gas: a brand or "Other"
  const [only24h, setOnly24h] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false); // phone only: the bottom sheet with the station list
  const markers = useRef({});

  // the position is tracked from page load; "Find chargers near me" only switches the list to the closest 10
  const { pos, accuracy, status, retry } = location;
  const [nearMe, setNearMe] = useState(false);
  const [anchor, setAnchor] = useState(null); // position the nearby list is sorted from
  const [flown, setFlown] = useState(false);

  // refresh the anchor after about 200 m so the list does not reshuffle on every GPS update
  if (nearMe && pos && (!anchor || distanceKm(anchor, pos) > REFRESH_NEARBY_KM)) setAnchor(pos);

  // fly to the user once, on the first fix, unless they already picked a station or are outside Cambodia
  if (pos && !flown) {
    setFlown(true);
    if (!selected && L.latLngBounds(CAMBODIA_BOUNDS).contains(pos)) setFlyTarget(pos);
  }

  const origin = nearMe ? anchor : null;

  // filtering and "closest to me" happen in the browser, so filter clicks are instant
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter(
      (s) =>
        (!plug || (kind === "ev" ? s.connectors.includes(plug) : plug === "Other" ? !GAS_BRANDS[s.brand] : s.brand === plug)) &&
        (!only24h || isOpen24h(s)) &&
        (!q || s.name.toLowerCase().includes(q)),
    );
    if (!origin) return list;
    return list
      .map((s) => ({ ...s, distanceKm: distanceKm(origin, [s.latitude, s.longitude]) }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, NEARBY_COUNT);
  }, [all, kind, plug, only24h, query, origin]);

  const setMarkerRef = useCallback((id, el) => {
    markers.current[id] = el;
  }, []);

  const findNearMe = () => {
    if (status === "denied" || status === "unavailable") retry();
    setNearMe(true);
    setSheetOpen(true); // phone: show the closest stations right away
    if (pos) {
      setAnchor(pos);
      setSelected(null);
      setFlyTarget([...pos]); // a new array each time, so the map re-centers even if you panned away
    }
  };

  const select = (s) => {
    setSheetOpen(false); // phone: close the sheet so the station is visible on the map
    setSelected(s);
    setFlyTarget([s.latitude, s.longitude]);
    setTimeout(() => markers.current[s.id]?.openPopup(), 850);
  };

  return (
    // phone: filters on top, map in the middle, station list as a bottom sheet
    // desktop: filters and list stacked in the left column, map on the right
    <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] md:grid-cols-[clamp(340px,34%,460px)_1fr] md:grid-rows-[auto_minmax(0,1fr)] md:gap-x-3 md:px-3 md:pb-3">
      <FilterBar
        kind={kind}
        onKind={onKind}
        plug={plug}
        setPlug={setPlug}
        only24h={only24h}
        setOnly24h={setOnly24h}
        query={query}
        setQuery={setQuery}
        nearMe={!!origin}
        onNearMe={findNearMe}
        onClearNearMe={() => setNearMe(false)}
        locating={nearMe && !anchor && status === "locating"}
        error={loadError}
      />

      <div className="relative isolate min-h-0 md:col-start-2 md:row-span-2 md:row-start-1 md:overflow-hidden md:rounded-[28px]">
        <MapContainer
          center={[11.5564, 104.9282]}
          zoom={12}
          className="absolute inset-0"
          zoomControl={false}
          minZoom={7}
          maxBounds={CAMBODIA_BOUNDS}
          maxBoundsViscosity={1}
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            keepBuffer={4}
            noWrap
            bounds={CAMBODIA_BOUNDS}
            attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          <ResizeWatcher />
          <FlyTo target={flyTarget} />
          <KeepInView pos={pos} />
  
          {pos && (
            <>
              <Circle
                center={pos}
                radius={Math.min(accuracy, 1500)}
                pathOptions={{ color: "#2563EB", weight: 1, fillColor: "#2563EB", fillOpacity: 0.1 }}
              />
              <Marker position={pos} icon={youIcon} zIndexOffset={1000} keyboard={false}>
                <Popup>
                  <div className="px-4 py-3 text-sm">
                    <p className="font-bold">You are here</p>
                    {place?.label && <p className="mt-0.5 text-muted">{place.label}</p>}
                  </div>
                </Popup>
              </Marker>
            </>
          )}
  
          <StationClusters
            stations={visible}
            selectedId={selected?.id}
            renderPin={(s) => (
              <StationMarker key={s.id} station={s} selected={selected?.id === s.id} onPick={setSelected} setRef={setMarkerRef} />
            )}
          />
        </MapContainer>
      </div>

      <StationList
        stations={visible}
        nearMe={!!origin}
        selectedId={selected?.id}
        onSelect={select}
        open={sheetOpen}
        onToggle={() => setSheetOpen((o) => !o)}
      />
    </div>
  );
}
