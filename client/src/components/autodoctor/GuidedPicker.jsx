import { useEffect, useState } from "react";
import { LuCheck, LuTriangleAlert } from "react-icons/lu";
import { fetchCarModels, fetchRepairs } from "../../api/autodoctor";
import { pill } from "./styles";

function Pill({ onClick, active, disabled, className = "rounded-full", children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`${className} ${pill(active)}`}
    >
      {children}
    </button>
  );
}

// the tap path: pick a car, then pick its problem. No AI, so the price is instant and comes from the table.
export default function GuidedPicker({ busy, car, onCar, onPick }) {
  const [cars, setCars] = useState([]);
  const [repairs, setRepairs] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    fetchCarModels()
      .then((c) => active && (setCars(c), setError("")))
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [reload]);

  const chooseCar = async (c) => {
    onCar(c);
    setRepairs(null);
    setError("");
    try {
      setRepairs(await fetchRepairs(c.model));
    } catch (e) {
      setError(e.message);
    }
  };

  const failure = error && (
    <p className="flex items-center gap-2 text-sm text-ink">
      <LuTriangleAlert className="shrink-0" aria-hidden="true" /> {error}
      <button
        onClick={() => (car ? chooseCar(car) : setReload((n) => n + 1))}
        className="font-semibold underline"
      >
        Try again
      </button>
    </p>
  );

  if (!car) {
    return (
      <>
        <h2 className="text-sm font-semibold text-muted">Which car?</h2>
        <div className="flex flex-wrap gap-1.5">
          {cars.map((c) => (
            <Pill key={c.model} onClick={() => chooseCar(c)}>
              {c.brand} {c.model}
            </Pill>
          ))}
        </div>
        {failure}
      </>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <LuCheck className="text-primaryDark" aria-hidden="true" /> {car.brand} {car.model}
        </p>
        <button
          type="button"
          onClick={() => {
            onCar(null);
            setError("");
          }}
          className="text-sm font-semibold underline"
        >
          Change car
        </button>
      </div>
      <h2 className="text-sm font-semibold text-muted">What is the problem?</h2>
      <div className="grid grid-cols-2 gap-1.5">
        {repairs?.map((r) => (
          <Pill
            key={r.slug}
            disabled={busy}
            onClick={() => onPick(car, r)}
            className="rounded-2xl text-left leading-tight"
          >
            {r.repair}
          </Pill>
        ))}
        {!repairs && !error && <p className="col-span-2 text-sm text-muted">Loading problems…</p>}
      </div>
      {failure}
    </>
  );
}
