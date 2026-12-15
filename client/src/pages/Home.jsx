import { useState } from "react";
import { LuArrowUpRight, LuCarFront, LuWrench } from "react-icons/lu";
import { Link } from "react-router-dom";
import StationPreview from "../components/StationPreview";
import AppHeader from "../components/layout/AppHeader";
import useStations from "../hooks/useStations";

function Tool({ to, icon: Icon, tint, title, text, delay }) {
  return (
    <Link
      to={to}
      style={{ animationDelay: delay }}
      className={`rise group flex min-w-0 flex-col justify-between gap-3 rounded-[28px] p-4 text-ink no-underline transition duration-200 hover:-translate-y-1 md:min-h-44 md:p-5 ${tint}`}
    >
      <span className="flex items-start justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white">
          <Icon size={22} aria-hidden="true" />
        </span>
        <LuArrowUpRight size={22} aria-hidden="true" className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
      </span>
      <span>
        <span className="block font-display text-xl font-bold leading-tight">{title}</span>
        <span className="mt-1 block text-sm leading-snug text-muted">{text}</span>
      </span>
    </Link>
  );
}

// the front door: says what the site does and sends people to the right tool, on one screen
export default function Home() {
  const [kind, setKind] = useState("ev");
  const { stations: evs } = useStations();
  const { stations: gas } = useStations("gas-stations");
  const shown = kind === "ev" ? evs : gas;
  const noun = kind === "ev" ? "EV chargers" : "gas stations";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper font-instrumentsans text-ink">
      <div className="mx-auto w-full max-w-6xl">
        <AppHeader />
      </div>

      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:grid-rows-[1fr_auto] md:gap-4 md:px-6 md:pb-8">
        <div className="rise shrink-0 md:self-center">
          <h1 className="font-display text-[2.5rem] font-extrabold leading-[0.95] tracking-tight md:text-6xl lg:text-7xl">
            Drive smarter in Cambodia.
          </h1>
          <p className="mt-3 max-w-md text-base text-muted md:mt-5 md:text-lg">
            Find a charger or gas station, check a repair price, or see what your car is worth.
          </p>
        </div>

        <div
          style={{ animationDelay: "80ms" }}
          className="rise group relative min-h-44 flex-1 overflow-hidden rounded-[32px] bg-primaryTint md:col-start-2 md:row-span-2 md:row-start-1 md:min-h-0"
        >
          <div className="absolute inset-0 isolate">
            <StationPreview key={kind} stations={shown} />
          </div>
          {/* above the card's link, so switching does not leave the page */}
          <div className="absolute left-3 top-3 z-10 flex gap-1 rounded-full bg-white p-1 shadow-md">
            {[["ev", "EV"], ["gas", "Gas"]].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setKind(id)}
                aria-pressed={kind === id}
                className={`min-h-9 rounded-full px-4 text-sm font-semibold text-ink ${kind === id ? "bg-primaryTint" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-[10px] text-muted">
            <a href="https://www.openstreetmap.org/copyright" className="relative z-10 text-muted no-underline">
              © OpenStreetMap
            </a>
          </p>
          <Link to={kind === "ev" ? "/map" : "/map?kind=gas"} className="absolute inset-0 flex flex-col justify-end p-2 text-ink no-underline md:p-3">
            <span className="flex items-center justify-between gap-3 rounded-[26px] bg-white p-3 pl-4 shadow-lg md:p-4 md:pl-5">
              <span className="min-w-0">
                <span className="block font-display text-xl font-bold leading-tight md:text-2xl">Charge &amp; fuel map</span>
                <span className="mt-1 block text-xs text-muted md:text-sm">
                  {shown.length ? `${shown.length.toLocaleString("en-US")} ${noun}` : `No ${noun} to show yet`}
                </span>
              </span>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary transition group-hover:scale-110">
                <LuArrowUpRight size={24} aria-hidden="true" />
              </span>
            </span>
          </Link>
        </div>

        <nav aria-label="Car tools" className="grid shrink-0 grid-cols-2 gap-3 md:col-start-1 md:row-start-2 md:gap-4">
          <Tool
            to="/autodoctor"
            icon={LuWrench}
            tint="bg-[#FCEBD0]"
            title="Repair price check"
            text="Know a fair price before you pay."
            delay="160ms"
          />
          <Tool
            to="/autodoctor?tab=value"
            icon={LuCarFront}
            tint="bg-[#E8E5FB]"
            title="Used-car value"
            text="See what your car is worth."
            delay="240ms"
          />
        </nav>
      </main>
    </div>
  );
}
