import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import EvMap from "../components/EvMap";
import InfoDialog from "../components/InfoDialog";
import Navbar from "../components/layout/Navbar";
import useLiveLocation from "../hooks/useLiveLocation";
import usePlaceName from "../hooks/usePlaceName";
import useStations from "../hooks/useStations";

// a navbar and a full-screen map with its filter panel
export default function MapPage() {
  const [params, setParams] = useSearchParams();
  const kind = params.get("kind") === "gas" ? "gas" : "ev";
  const setKind = (next) => setParams(next === "gas" ? { kind: "gas" } : {}, { replace: true });
  const { stations, error } = useStations(`${kind}-stations`);
  const location = useLiveLocation();
  const place = usePlaceName(location.pos);
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper font-instrumentsans text-ink">
      <Navbar status={location.status} place={place} onRetry={location.retry} onInfo={() => setInfoOpen(true)} />
      <EvMap
        key={kind}
        kind={kind}
        onKind={setKind}
        stations={stations}
        loadError={error}
        location={location}
        place={place}
      />
      <InfoDialog open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  );
}
