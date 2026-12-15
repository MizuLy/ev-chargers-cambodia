import { useState } from "react";
import { LuNavigation, LuPhone } from "react-icons/lu";

const usd = (n) => `$${n.toLocaleString("en-US")}`;
const carType = (g) => (g.evCertified && g.servesNormal ? "EV and regular" : g.evCertified ? "EV only" : "Regular cars");

function Garage({ g }) {
  const round = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border !text-ink no-underline";
  return (
    <li className="flex items-center gap-3 rounded-3xl bg-white py-1 pl-4 pr-1.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{g.name}</p>
        <p className="truncate text-xs text-muted">
          {g.distanceKm} km · {g.driveMins} min · {carType(g)}
        </p>
      </div>
      <a
        href={g.mapsUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Directions to ${g.name}`}
        className={`${round} border-transparent bg-[var(--tint)]`}
      >
        <LuNavigation size={18} aria-hidden="true" />
      </a>
      <a href={`tel:${g.phone.replace(/\s/g, "")}`} aria-label={`Call ${g.name}`} className={`${round} border-transparent bg-paper`}>
        <LuPhone size={18} aria-hidden="true" />
      </a>
    </li>
  );
}

function Levels({ items, active, onPick }) {
  return (
    <div className="flex gap-2">
      {items.map((l) => (
        <button
          key={l.severity}
          type="button"
          aria-pressed={active === l.severity}
          onClick={() => onPick(l.severity)}
          className={`flex-1 rounded-full border px-3 py-1.5 text-sm font-semibold capitalize text-ink ${
            active === l.severity ? "border-ink bg-[var(--tint)]" : "border-transparent bg-paper hover:border-ink"
          }`}
        >
          {l.severity}
        </button>
      ))}
    </div>
  );
}

// the price card and the nearest garages for one result; give it a new `key` for each new result
export default function RepairResult({ result, pos }) {
  const [picked, setPicked] = useState(null); // level the user chose, overriding the AI's

  if (result.writeOff) {
    return (
      <article className="space-y-2 rounded-2xl border border-[#E63946] bg-[#FDECEE] p-4 text-ink">
        <h3 className="font-bold">{result.diagnosis.detectedCar}: very serious damage</h3>
        <p className="text-sm">{result.diagnosis.answer}</p>
        <p className="text-sm font-semibold">
          This may not be worth repairing yourself. If you have PPI motor insurance, start a claim before any garage
          touches the car.
        </p>
      </article>
    );
  }

  const { price, diagnosis } = result;
  // the chosen level wins; otherwise what the AI judged, or the whole span when it could not tell
  const level = price.levels.find((l) => l.severity === picked);
  const shown = level ?? price;
  const severity = level ? level.severity : price.severity;
  const squeeze = "[@media(max-height:700px)_and_(max-width:767px)]:hidden"; // short phones drop the small print

  return (
    <>
      <article className="space-y-1.5 rounded-[28px] bg-white p-3 md:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-bold">{diagnosis.detectedCar}</h3>
            <p className="truncate text-sm text-muted">{diagnosis.issue}</p>
          </div>
          {price.placeholder && (
            <span className="shrink-0 rounded-full bg-[var(--tint)] px-2.5 py-0.5 text-xs font-semibold text-ink">
              Sample data
            </span>
          )}
          {price.source === "ai-estimate" && (
            <span className="shrink-0 rounded-full bg-[#FCEBD0] px-2.5 py-0.5 text-xs font-semibold text-ink">
              AI estimate
            </span>
          )}
        </div>

        {price.levels.length > 0 && (
          <div>
            <Levels items={price.levels} active={severity} onPick={setPicked} />
            {severity === "unknown" && <p className="mt-1 text-xs text-muted">Pick how bad it is to narrow the price.</p>}
          </div>
        )}

        <p className="rounded-3xl bg-[var(--tint)] py-2 text-center font-display text-3xl font-extrabold md:py-4 md:text-4xl">
          {usd(shown.minUsd)} – {usd(shown.maxUsd)}
        </p>
        <p className="rounded-full bg-[#FDECEE] px-3 py-1.5 text-center text-sm font-bold">
          Do not pay more than {usd(shown.overchargeAboveUsd)}
        </p>
        {diagnosis.answer && <p className="line-clamp-2 text-sm">{diagnosis.answer}</p>}
        {diagnosis.tip && <p className={`line-clamp-2 text-xs font-semibold ${squeeze}`}>Tip: {diagnosis.tip}</p>}
        <p className={`text-xs text-muted ${squeeze}`}>Benchmark only. Final quote after inspection.</p>
      </article>

      <div>
        <h3 className="mb-1 truncate text-sm font-semibold text-muted">
          Nearest garages{price.placeholder ? " · sample data" : ""}
          {pos ? "" : " · from city centre"}
        </h3>
        <ul className="space-y-1">
          {result.garages.map((g) => (
            <Garage key={g.id} g={g} />
          ))}
        </ul>
      </div>
    </>
  );
}
