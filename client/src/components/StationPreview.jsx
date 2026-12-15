import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { stationColor } from "../utils/stations";

const CAMBODIA = [
  [10.4, 102.4],
  [14.6, 107.6],
];

// frames every station, leaving room at the bottom for the card's label
function Fit({ stations }) {
  const map = useMap();
  useEffect(() => {
    const fit = () => {
      map.invalidateSize();
      const bounds = stations.length ? stations.map((s) => [s.latitude, s.longitude]) : CAMBODIA;
      map.fitBounds(bounds, { paddingTopLeft: [12, 12], paddingBottomRight: [12, 96], animate: false });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map, stations]);
  return null;
}

// a still map for the home page: no dragging or zooming, the whole card is a link
export default function StationPreview({ stations }) {
  return (
    <MapContainer
      center={[12.5, 105]}
      zoom={7}
      zoomSnap={0.25}
      preferCanvas
      className="absolute inset-0"
      zoomControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
      attributionControl={false}
    >
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit stations={stations} />
      {stations.map((s) => (
        <CircleMarker
          key={s.id}
          center={[s.latitude, s.longitude]}
          radius={stations.length > 400 ? 3 : 5}
          interactive={false}
          pathOptions={{ color: "#17231F", weight: 1, opacity: 0.5, fillColor: stationColor(s), fillOpacity: 1 }}
        />
      ))}
    </MapContainer>
  );
}
