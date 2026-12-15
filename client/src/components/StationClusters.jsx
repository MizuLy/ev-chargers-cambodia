import { useState } from "react";
import L from "leaflet";
import { Marker, useMap, useMapEvents } from "react-leaflet";

const CELL_PX = 64; // pins closer than one grid cell merge
const PINS_FROM_ZOOM = 15; // from here on every station has its own pin

const bubbleIcons = new Map();
const bubbleIcon = (count) => {
  if (!bubbleIcons.has(count)) {
    const size = count < 10 ? 40 : count < 100 ? 46 : 54;
    bubbleIcons.set(
      count,
      L.divIcon({ className: "ev-cluster", html: `<span>${count}</span>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2] }),
    );
  }
  return bubbleIcons.get(count);
};

// Zoomed out, nearby stations show as one numbered bubble (the PPI website's grid rule).
// `renderPin(station)` draws a single station; the picked one always keeps its own pin so its popup can open.
export default function StationClusters({ stations, selectedId, renderPin }) {
  const map = useMap();
  const [view, setView] = useState(() => ({ zoom: map.getZoom(), area: map.getBounds().pad(0.3) }));
  useMapEvents({ moveend: () => setView({ zoom: map.getZoom(), area: map.getBounds().pad(0.3) }) });
  const { zoom, area } = view;
  const near = stations.filter((s) => s.id === selectedId || area.contains([s.latitude, s.longitude]));

  if (zoom >= PINS_FROM_ZOOM) return near.map(renderPin);

  const single = [];
  const cells = new Map();
  for (const s of near) {
    if (s.id === selectedId) {
      single.push(s);
      continue;
    }
    const p = map.project([s.latitude, s.longitude], zoom);
    const key = `${Math.floor(p.x / CELL_PX)}:${Math.floor(p.y / CELL_PX)}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(s);
  }

  const bubbles = [];
  for (const [key, group] of cells) {
    if (group.length === 1) {
      single.push(group[0]);
      continue;
    }
    const center = [
      group.reduce((sum, s) => sum + s.latitude, 0) / group.length,
      group.reduce((sum, s) => sum + s.longitude, 0) / group.length,
    ];
    bubbles.push(
      <Marker
        key={`${zoom}:${key}:${group.length}`}
        position={center}
        icon={bubbleIcon(group.length)}
        title={`${group.length} stations. Tap to zoom in.`}
        eventHandlers={{ click: () => map.flyTo(center, Math.min(zoom + 2, PINS_FROM_ZOOM), { duration: 0.5 }) }}
      />,
    );
  }

  return (
    <>
      {bubbles}
      {single.map(renderPin)}
    </>
  );
}
