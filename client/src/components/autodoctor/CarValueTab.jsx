import { useEffect, useState } from "react";
import { LuCarFront, LuSearch, LuShieldCheck, LuTriangleAlert } from "react-icons/lu";
import { fetchCarModels, fetchCarValue } from "../../api/autodoctor";
import { card, formPanel, pill, primaryButton } from "./styles";

const OTHER = "other";
const CONDITIONS = [
  { id: "clean", label: "Clean, original paint" },
  { id: "normal", label: "Normal used" },
];

const usd = (n) => `$${n.toLocaleString("en-US")}`;

function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full ${pill(active)}`}
    >
      {children}
    </button>
  );
}

function Step({ title, children }) {
  return (
    <div>
      <h2 className="mb-1.5 text-sm font-semibold text-muted">{title}</h2>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

export default function CarValueTab() {
  const [models, setModels] = useState([]);
  const [modelsError, setModelsError] = useState("");
  const [reload, setReload] = useState(0);
  const [model, setModel] = useState(null); // model name, OTHER, or null
  const [range, setRange] = useState(null);
  const [condition, setCondition] = useState("normal");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(true); // phone only: the form hides while a result is showing

  useEffect(() => {
    let active = true;
    fetchCarModels()
      .then((m) => active && (setModels(m), setModelsError("")))
      .catch((e) => active && setModelsError(e.message));
    return () => {
      active = false;
    };
  }, [reload]);

  const picked = models.find((m) => m.model === model);
  const canCheck = Boolean(picked && range) && !busy;

  const pickModel = (m) => {
    setModel(m);
    setRange(null);
    setResult(null);
    setError("");
  };

  const check = async () => {
    setBusy(true);
    setError("");
    try {
      setResult(await fetchCarValue(picked.model, range.split("-")[0], condition));
      setEditing(false);
    } catch (e) {
      setResult(null);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const showResult = result && !editing; // md and up always shows both

  return (
    <>
      <section className={`${showResult ? "hidden md:flex" : "flex"} min-h-0 flex-col gap-3 overflow-y-auto ${formPanel} [&>*]:shrink-0`}>
        <Step title="Which car?">
          {models.map((m) => (
            <Pill key={m.model} active={model === m.model} onClick={() => pickModel(m.model)}>
              {m.brand} {m.model}
            </Pill>
          ))}
          <Pill active={model === OTHER} onClick={() => pickModel(OTHER)}>
            Other car
          </Pill>
        </Step>

        {modelsError && (
          <p className="flex items-center gap-2 text-sm text-ink">
            <LuTriangleAlert className="shrink-0" aria-hidden="true" /> {modelsError}
            <button onClick={() => setReload((n) => n + 1)} className="font-semibold underline">
              Try again
            </button>
          </p>
        )}

        {model === OTHER && (
          <p className="rounded-3xl bg-[var(--tint)] p-4 text-sm">
            No benchmark for this car yet. We only show prices we can back with data.
          </p>
        )}

        {picked && (
          <Step title="Which years?">
            {picked.years.map((y) => (
              <Pill key={y} active={range === y} onClick={() => setRange(y)}>
                {y.replace("-", "–")}
              </Pill>
            ))}
          </Step>
        )}

        {picked && (
          <Step title="Condition">
            {CONDITIONS.map((c) => (
              <Pill key={c.id} active={condition === c.id} onClick={() => setCondition(c.id)}>
                {c.label}
              </Pill>
            ))}
          </Step>
        )}

        <button
          type="button"
          onClick={check}
          disabled={!canCheck}
          className={primaryButton}
        >
          {busy ? "Checking…" : "Check fair market value"}
        </button>

        {error && (
          <p className="flex items-center gap-2 text-sm text-ink">
            <LuTriangleAlert className="shrink-0" aria-hidden="true" /> {error}
            <button onClick={check} className="font-semibold underline">
              Try again
            </button>
          </p>
        )}
      </section>

      {showResult && (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="flex shrink-0 items-center gap-2 rounded-full bg-white p-2.5 text-left md:hidden"
        >
          <LuSearch className="mx-2 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{result.carTitle}</span>
          <span className="shrink-0 pr-1 text-sm font-semibold text-ink underline">Change</span>
        </button>
      )}

      <section className={`${showResult ? "flex" : "hidden md:flex"} min-h-0 flex-1 flex-col gap-3 overflow-y-auto`}>
        {!result && (
          <div className={`${card} flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center`}>
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--tint)]">
              <LuCarFront size={28} aria-hidden="true" />
            </span>
            <p className="max-w-60 font-display text-lg font-bold leading-snug">
              Pick a car, its years and its condition to see a fair market range.
            </p>
          </div>
        )}
        {result && (
          <article className={`${card} space-y-3 p-5`}>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold">
                {result.carTitle} <span className="font-medium text-muted">({result.yearRange})</span>
              </h3>
              {result.placeholder && (
                <span className="shrink-0 rounded-full bg-[var(--tint)] px-2.5 py-0.5 text-xs font-semibold text-ink">
                  Sample data
                </span>
              )}
            </div>
            <p className="rounded-3xl bg-[var(--tint)] py-5 text-center font-display text-3xl font-extrabold md:text-4xl">
              {usd(result.marketMinUsd)} – {usd(result.marketMaxUsd)}
            </p>
            <p className="flex items-center gap-2 text-sm">
              <LuShieldCheck className="shrink-0 text-primaryDark" aria-hidden="true" />
              Indicative PPI motor insurance: about {usd(result.indicativeInsuranceUsd)} a year
            </p>
            <p className="text-xs text-muted">Cambodia market benchmark. Confirm with a physical inspection.</p>
          </article>
        )}
      </section>
    </>
  );
}
