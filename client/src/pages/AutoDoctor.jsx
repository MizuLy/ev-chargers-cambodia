import { useState } from "react";
import { LuMap } from "react-icons/lu";
import { Link, useSearchParams } from "react-router-dom";
import CarValueTab from "../components/autodoctor/CarValueTab";
import RepairCheckTab from "../components/autodoctor/RepairCheckTab";
import AppHeader from "../components/layout/AppHeader";
import useLiveLocation from "../hooks/useLiveLocation";

// each tool keeps the color of its card on the home page
const TABS = [
  ["repair", "Fair repair check", "#FCEBD0", "Know a fair price before you pay."],
  ["value", "Used-car value", "#E8E5FB", "See what your car is worth."],
];

// one screen, no page scrolling: a header, tabs, and a body that the active tab fills
export default function AutoDoctor() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") === "value" ? "value" : "repair");
  const { pos } = useLiveLocation();
  const [, , tint, headline] = TABS.find(([id]) => id === tab);

  return (
    <div
      style={{ "--tint": tint }}
      className="flex h-dvh flex-col overflow-hidden bg-paper font-instrumentsans text-ink"
    >
      <div className="mx-auto w-full max-w-5xl">
        <AppHeader>
          <Link
            to="/map"
            className="flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink no-underline hover:bg-primaryTint"
          >
            <LuMap size={18} aria-hidden="true" /> Map
          </Link>
        </AppHeader>
      </div>

      <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 px-3 pb-3 md:gap-4 md:px-6 md:pb-6">
        <div className="flex shrink-0 flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h1 className="sr-only font-display text-4xl font-extrabold leading-none tracking-tight md:not-sr-only">
            {headline}
          </h1>
          <div role="tablist" className="grid shrink-0 grid-cols-2 gap-1 rounded-full bg-white p-1 md:w-80">
            {TABS.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`rounded-full px-3 py-2 text-sm font-semibold text-ink transition ${
                  tab === id ? "bg-[var(--tint)]" : "hover:bg-paper"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3 md:grid md:grid-cols-[minmax(320px,400px)_minmax(0,1fr)] md:gap-5">
          {tab === "repair" ? <RepairCheckTab pos={pos} /> : <CarValueTab />}
        </div>
      </main>
    </div>
  );
}
