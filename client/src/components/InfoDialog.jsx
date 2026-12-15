import { useEffect, useRef, useState } from "react";
import { LuChevronDown, LuChevronUp, LuX, LuZoomIn } from "react-icons/lu";
import PlugBadge from "./ui/PlugBadge";
import { markerColor } from "../utils/stations";

// Which plug a car has depends on the market it was built for, so there is no per-model table that could be wrong;
// brands are given only as examples of where each standard comes from. The pictures are EVESCO infographics supplied
// by the site owner. The GB/T picture shows the AC plug, so its caption says the DC fast-charging plug is a different
// connector.
const brand = (name, file) => ({ name, src: `/guide/brands/${file}` });
const PLUGS = [
  {
    name: "GB/T",
    connectors: ["GBT_DC"],
    summary: "The Chinese standard. AC and DC fast charging use two separate ports.",
    details:
      "Cars built for China use it, for example many BYD, Geely, Zeekr, NIO and XPeng models sold there, and China-market versions of foreign brands.",
    photo: {
      src: "/guide/plugs/gbt-ac-connector-1024x1024.png",
      alt: "The GB/T AC plug and socket: a round connector with seven contacts",
      caption: "The AC plug. The DC fast-charging plug is a separate connector.",
    },
    brands: [brand("BYD", "byd.svg"), brand("Geely", "geely.svg"), brand("Zeekr", "zeekr.svg"), brand("NIO", "nio.svg"), brand("XPeng", "xpeng.svg")],
  },
  {
    name: "CCS2",
    connectors: ["CCS2"],
    summary: "The European standard. AC and DC fast charging share one port.",
    details:
      "It looks like a Type 2 AC port with two extra pins underneath. Cars built for Europe and similar markets use it, for example Volkswagen, BMW and Mercedes-Benz models sold there, and export versions of many Chinese brands. Which export models have it varies by model and year.",
    photo: {
      src: "/guide/plugs/CCS-2-DC-EV-charging-connector-socket-and-plug-EVESCO-1024x1024.png",
      alt: "The CCS2 DC plug and socket: a Type 2 round port with two large DC pins below it",
      caption: "CCS2 for DC fast charging.",
    },
    brands: [brand("Volkswagen", "volkswagen.svg"), brand("BMW", "bmw.svg"), brand("Mercedes-Benz", "mercedes-benz.svg")],
  },
];

const LEGEND = [
  { label: "GB/T", connectors: ["GBT_DC"] },
  { label: "CCS2", connectors: ["CCS2"] },
  { label: "Both plugs", connectors: ["GBT_DC", "CCS2"] },
  { label: "Not listed", connectors: [] },
];

const STEPS = [
  "Look at the DC charge port on your car, or in the owner's manual.",
  "A Type 2 port with two extra pins below it is CCS2. A separate DC port next to the AC port is usually GB/T.",
  "Adapters between the two exist, but ask your car's maker or dealer before using one.",
];

const link = "font-semibold text-primaryDark underline";

export default function InfoDialog({ open, onClose }) {
  const ref = useRef(null);

  // the native <dialog> gives us the backdrop, focus handling and the Escape key
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // a second dialog on top of the guide shows the clicked plug picture enlarged
  const [zoomed, setZoomed] = useState(null);
  const zoomRef = useRef(null);
  useEffect(() => {
    const dialog = zoomRef.current;
    if (zoomed && !dialog.open) dialog.showModal();
    if (!zoomed && dialog.open) dialog.close();
  }, [zoomed]);

  // which plug cards have their longer description open, and whether the notes at the bottom are open
  const [expanded, setExpanded] = useState({});
  const [notesOpen, setNotesOpen] = useState(false);

  return (
    <dialog
      ref={ref}
      onClose={(e) => e.target === ref.current && onClose()} // React also passes up the enlarged picture's close event
      onClick={(e) => e.target === ref.current && onClose()} // a click on the dimmed backdrop
      aria-labelledby="plug-guide-title"
      className="max-h-[90dvh] w-[min(680px,calc(100vw-1.5rem))] rounded-2xl bg-white p-0 font-instrumentsans text-ink shadow-2xl backdrop:bg-ink/40"
    >
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <h2 id="plug-guide-title" className="text-lg font-bold leading-snug">
          Which plug does my car use?
        </h2>
        <button
          onClick={onClose}
          aria-label="Close"
          className="-mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-paper hover:text-ink"
        >
          <LuX size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[calc(90dvh-4.5rem)] space-y-5 overflow-y-auto overscroll-contain px-5 py-4 text-sm">
        <p className="text-muted">
          It depends on the market your car was built for, not only the brand. The same model can come with different
          plugs in different countries, so check your own car.
        </p>

        {/* the two plugs */}
        <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2">
          {PLUGS.map((p) => (
            <article key={p.name} className="flex flex-col overflow-hidden rounded-xl border border-line">
              <button
                type="button"
                onClick={() => setZoomed({ ...p.photo, name: p.name })}
                aria-label={`Enlarge the ${p.name} plug picture`}
                className="relative block w-full cursor-zoom-in overflow-hidden bg-paper"
              >
                <img
                  src={p.photo.src}
                  alt={p.photo.alt}
                  width="1024"
                  height="1024"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
                <span
                  className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-ink shadow"
                  aria-hidden="true"
                >
                  <LuZoomIn size={16} />
                </span>
              </button>

              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex items-center gap-2">
                  <PlugBadge color={markerColor(p.connectors)} size="sm" />
                  <h3 className="text-base font-bold">{p.name}</h3>
                </div>
                <p className="text-muted">{p.summary}</p>

                <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label={`${p.name} brand examples`}>
                  {p.brands.map((b) => (
                    <li key={b.name} className="flex items-center">
                      <img src={b.src} alt={b.name} loading="lazy" className="h-5 w-auto max-w-[80px] object-contain" />
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => setExpanded((e) => ({ ...e, [p.name]: !e[p.name] }))}
                  aria-expanded={!!expanded[p.name]}
                  className="mt-auto flex items-center gap-1 pt-1 text-left text-xs font-semibold text-primaryDark"
                >
                  {expanded[p.name] ? "Less" : "More details"}
                  {expanded[p.name] ? <LuChevronUp size={16} aria-hidden="true" /> : <LuChevronDown size={16} aria-hidden="true" />}
                </button>
                {expanded[p.name] && (
                  <div className="space-y-1.5 text-xs text-muted">
                    <p>{p.details}</p>
                    <p className="italic">{p.photo.caption}</p>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* how to check */}
        <section className="rounded-xl border border-primary bg-primaryTint p-4">
          <h3 className="font-bold">How to check your car</h3>
          <ol className="mt-2 space-y-2">
            {STEPS.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-ink">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* pin colors */}
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted" aria-label="Pin colors on the map">
          <li className="font-semibold text-ink">Pin colors:</li>
          {LEGEND.map((l) => (
            <li key={l.label} className="flex items-center gap-1.5">
              <PlugBadge color={markerColor(l.connectors)} size="xs" />
              {l.label}
            </li>
          ))}
        </ul>

        {/* notes and credits */}
        <div className="border-t border-line pt-3">
          <button
            type="button"
            onClick={() => setNotesOpen((o) => !o)}
            aria-expanded={notesOpen}
            className="flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink"
          >
            Notes &amp; sources
            {notesOpen ? <LuChevronUp size={16} aria-hidden="true" /> : <LuChevronDown size={16} aria-hidden="true" />}
          </button>
          {notesOpen && (
            <div className="mt-2 space-y-3 text-xs text-muted">
              <ul className="list-disc space-y-1 pl-5">
                <li>Distances in the list are straight-line, not driving distance.</li>
                <li>Opening hours are as listed and can be out of date. Check before you drive out.</li>
                <li>If a station does not list its plug type, call ahead before you drive out.</li>
              </ul>
              <p>
                General information from{" "}
                <a
                  className={link}
                  href="https://www.gacgroup.com/en/news/article/ev-standards-key-differences-across-major-markets-277"
                  target="_blank"
                  rel="noreferrer"
                >
                  GAC Global
                </a>{" "}
                and{" "}
                <a
                  className={link}
                  href="https://abetterrouteplanner.com/resources/article/2026-02-09_global-ev-connectors"
                  target="_blank"
                  rel="noreferrer"
                >
                  A Better Routeplanner
                </a>
                . Plug pictures from EVESCO. Brand names and logos belong to their owners and are shown only to identify
                cars.
              </p>
            </div>
          )}
        </div>
      </div>

      <dialog
        ref={zoomRef}
        onClose={() => setZoomed(null)}
        onClick={(e) => e.target === zoomRef.current && setZoomed(null)} // a click on the dimmed backdrop
        aria-label={zoomed ? `${zoomed.name} plug picture, enlarged` : undefined}
        className="max-h-[94dvh] max-w-[94vw] overflow-visible rounded-xl bg-transparent p-0 backdrop:bg-ink/70"
      >
        {zoomed && (
          <div className="relative">
            <img src={zoomed.src} alt={zoomed.alt} className="block max-h-[90dvh] max-w-[92vw] rounded-xl object-contain" />
            <button
              onClick={() => setZoomed(null)}
              aria-label="Close enlarged picture"
              className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow"
            >
              <LuX size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </dialog>
    </dialog>
  );
}
