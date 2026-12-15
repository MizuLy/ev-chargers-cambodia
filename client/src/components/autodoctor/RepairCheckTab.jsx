import { useState } from "react";
import { LuSearch, LuTriangleAlert, LuWrench } from "react-icons/lu";
import { diagnoseRepair, quickCheck } from "../../api/autodoctor";
import DescribeForm from "./DescribeForm";
import GuidedPicker from "./GuidedPicker";
import RepairResult from "./RepairResult";
import { card, formPanel } from "./styles";

// Two ways in, both always on screen: pick a car and a problem (table price, no AI),
// or snap/describe it for anything the list does not cover (the AI reads it).
// Renders two panels for the page's layout: the input, and the result.
export default function RepairCheckTab({ pos }) {
  const [car, setCar] = useState(null); // the car picked in the list, shared with the photo/text path
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [resultId, setResultId] = useState(0); // a new id resets the result card's level choice
  const [asked, setAsked] = useState(""); // what the result answers, for the phone's recap bar
  const [editing, setEditing] = useState(true); // phone only: the input hides while a result is showing

  const run = async (fetchResult, label) => {
    setBusy(true);
    setError("");
    try {
      setResult(await fetchResult());
      setResultId((n) => n + 1);
      setAsked(label);
      setEditing(false);
    } catch (e) {
      setResult(null);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const describe = (text, photo) => {
    if (!text && !photo) return setError("Take a photo or describe the problem first");
    const carName = car && `${car.brand} ${car.model}`;
    run(() => diagnoseRepair({ text, photo, pos, car: carName }), [carName, text || "Photo"].filter(Boolean).join(" · "));
  };

  const pick = (car, repair) =>
    run(() => quickCheck(car.model, repair.slug, pos), `${car.brand} ${car.model} · ${repair.repair}`);

  const showResult = result && !editing; // on phones the result replaces the input; md and up shows both

  return (
    <>
      <section
        className={`${showResult ? "hidden md:flex" : "flex"} min-h-0 flex-col gap-2 overflow-y-auto md:gap-3 ${formPanel} [&>*]:shrink-0`}
      >
        <GuidedPicker busy={busy} car={car} onCar={setCar} onPick={pick} />
        <div className="flex items-center gap-3 text-xs font-semibold text-muted [@media(max-height:700px)_and_(max-width:767px)]:hidden">
          <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
        </div>
        <DescribeForm busy={busy} car={car && `${car.brand} ${car.model}`} onSubmit={describe} onError={setError} />
        {error && (
          <p className="flex items-start gap-2 text-sm text-ink">
            <LuTriangleAlert className="mt-0.5 shrink-0" aria-hidden="true" /> {error}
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
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{asked}</span>
          <span className="shrink-0 pr-1 text-sm font-semibold text-ink underline">Change</span>
        </button>
      )}

      <section className={`${showResult ? "flex" : "hidden md:flex"} min-h-0 flex-1 flex-col gap-3 overflow-y-auto`}>
        {result ? (
          <RepairResult key={resultId} result={result} pos={pos} />
        ) : (
          <div className={`${card} flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center`}>
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--tint)]">
              <LuWrench size={28} aria-hidden="true" />
            </span>
            <p className="max-w-52 font-display text-lg font-bold leading-snug">
              Your fair price and the nearest garages will show here.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
