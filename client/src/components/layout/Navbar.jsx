import { LuInfo, LuLocateFixed, LuWrench } from "react-icons/lu";
import { Link } from "react-router-dom";
import AppHeader from "./AppHeader";

// where the user is, in words, shown at the right of the navbar
function LocationChip({ status, place, onRetry }) {
  const base =
    "inline-flex h-10 min-w-0 max-w-full items-center gap-2 rounded-full bg-white px-3 text-sm md:px-4";
  const dot = <LuLocateFixed size={16} className="shrink-0 text-[#2563EB]" aria-hidden="true" />;

  if (status === "tracking") {
    const label = place?.label || "Your location is on the map";
    const outside = place && !place.inCambodia;
    return (
      <p className={base} title={outside ? "All charging stations are in Cambodia" : undefined}>
        {dot}
        <span className="truncate font-semibold">{label}</span>
        {outside && (
          <span className="hidden shrink-0 text-muted sm:inline">Stations are in Cambodia</span>
        )}
      </p>
    );
  }
  if (status === "locating") return <p className={`${base} text-muted`}>Finding your location…</p>;
  return (
    <p
      className={`${base} text-muted`}
      title={status === "denied" ? "Allow location in your browser's site settings" : undefined}
    >
      {dot}
      <span className="hidden truncate sm:inline">
        {status === "denied" ? "Location is off" : "Location unavailable"}
      </span>
      <button onClick={onRetry} className="shrink-0 font-semibold text-ink underline">
        Try again
      </button>
    </p>
  );
}

export default function Navbar({ status, place, onRetry, onInfo }) {
  return (
    <AppHeader>
        <LocationChip status={status} place={place} onRetry={onRetry} />
        <Link
          to="/autodoctor"
          aria-label="AutoDoctor: fair car prices"
          title="AutoDoctor"
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold text-ink no-underline hover:bg-[#FCEBD0] md:px-4"
        >
          <LuWrench size={18} aria-hidden="true" />
          <span className="hidden md:inline">AutoDoctor</span>
        </Link>
        <button
          onClick={onInfo}
          aria-label="Plug guide: which plug does my car use?"
          title="Plug guide"
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold text-ink hover:bg-primaryTint md:px-4"
        >
          <LuInfo size={18} aria-hidden="true" />
          <span className="hidden md:inline">Plug guide</span>
        </button>
    </AppHeader>
  );
}
