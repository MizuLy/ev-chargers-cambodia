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

function ChatDetails({ result }) {
  const { diagnosis, price } = result;
  return (
    <>
      {result.likelyTotalLoss && <p className="rounded-2xl bg-[#FDECEE] px-3 py-2 text-sm font-bold">Likely total loss: get an insurer or structural specialist to inspect it before approving repairs. The estimate below covers identifiable repair scope, not a final insurance valuation.</p>}
      {diagnosis.parts?.length > 0 && (
        <div className="rounded-3xl bg-paper p-3">
          <h4 className="mb-1 text-sm font-bold">Visible damage</h4>
          <ul className="space-y-1 text-sm">
            {diagnosis.parts.map((part, index) => <li key={`${part.name}-${index}`}><strong>{part.name}</strong> · {part.observation} <span className="text-xs text-muted">({part.confidence} confidence)</span></li>)}
          </ul>
        </div>
      )}
      {diagnosis.safetyWarning && <p className="rounded-2xl bg-[#FDECEE] px-3 py-2 text-sm font-semibold">Safety note: {diagnosis.safetyWarning}</p>}
      {price.lineItems?.length > 0 && (
        <div className="rounded-3xl bg-paper p-3 text-sm">
          <h4 className="mb-1 font-bold">Estimate breakdown</h4>
          {price.lineItems.map((item, index) => <div key={`${item.item}-${index}`} className="flex justify-between gap-2"><span>{item.item}</span><span>${item.minUsd.toLocaleString()}–${item.maxUsd.toLocaleString()}</span></div>)}
        </div>
      )}
      {price.explanation && <p className="text-sm text-muted">{price.explanation}</p>}
      {price.sources?.length > 0 && (
        <div className="text-xs text-muted">
          <p className="font-semibold text-ink">Price research sources</p>
          <ul className="list-inside list-disc">
            {price.sources.slice(0, 5).map((source) => <li key={source.uri}><a href={source.uri} target="_blank" rel="noreferrer" className="!text-ink underline">{source.title}</a></li>)}
          </ul>
        </div>
      )}
      {price.searchQueries?.length > 0 && <p className="text-xs text-muted">Searches used: {price.searchQueries.slice(0, 2).join(" · ")}</p>}
    </>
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

  if (result.priceUnavailable) {
    return (
      <article className="space-y-2 rounded-2xl border border-[#E08A12] bg-[#FCEBD0] p-4 text-ink">
        <h3 className="font-bold">{result.diagnosis.detectedCar}: price needs inspection</h3>
        <p className="text-sm">{result.diagnosis.answer || result.reply}</p>
        {result.diagnosis.parts?.length > 0 && (
          <div className="rounded-2xl bg-white/60 p-3 text-sm">
            <p className="mb-1 font-bold">Parts identified</p>
            <ul className="list-inside list-disc">
              {result.diagnosis.parts.map((part, index) => <li key={`${part.name}-${index}`}>{part.name}: {part.observation}</li>)}
            </ul>
          </div>
        )}
        {result.diagnosis.safetyWarning && <p className="text-sm font-semibold">Safety note: {result.diagnosis.safetyWarning}</p>}
        <p className="text-sm font-semibold">No reliable number was available, so AutoDoctor did not invent a quote.</p>
      </article>
    );
  }

  const { price, diagnosis } = result;
  const isChat = result.chat;
  // the chosen level wins; otherwise what the AI judged, or the whole span when it could not tell
  const level = price.levels?.find((l) => l.severity === picked);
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
          {price.source === "web-research" && (
            <span className="shrink-0 rounded-full bg-[#DDF1EE] px-2.5 py-0.5 text-xs font-semibold text-ink">
              Web researched
            </span>
          )}
        </div>

        {price.levels?.length > 0 && (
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
        {isChat && <ChatDetails result={result} />}
        {diagnosis.tip && <p className={`line-clamp-2 text-xs font-semibold ${squeeze}`}>Tip: {diagnosis.tip}</p>}
        <p className={`text-xs text-muted ${squeeze}`}>{isChat ? "AI and research estimate. Final quote after inspection." : "Benchmark only. Final quote after inspection."}</p>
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
