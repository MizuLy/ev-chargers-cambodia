import { useEffect, useState } from "react";
import { LuCamera, LuChevronLeft, LuSend, LuX } from "react-icons/lu";
import { fetchCarModels, fetchRepairs } from "../../api/autodoctor";
import RepairResult from "./RepairResult";
import { primaryButton } from "./styles";

const MAX_PHOTO = 5 * 1024 * 1024;

export default function VehicleChat({ busy, car, messages, result, pos, onCar, onPick, onSend, onError }) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState([]);
  const [cars, setCars] = useState([]);
  const [selectedCar, setSelectedCar] = useState(car);
  const [repairs, setRepairs] = useState(null);
  const [optionsError, setOptionsError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    if (!lightbox) return undefined;
    const closeOnEscape = (event) => event.key === "Escape" && setLightbox(null);
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [lightbox]);

  useEffect(() => {
    let active = true;
    fetchCarModels().then((items) => active && setCars(items)).catch((error) => active && setOptionsError(error.message));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!car) return;
    fetchRepairs(car.model).then(setRepairs).catch((error) => setOptionsError(error.message));
  }, [car]);

  const chooseCar = async (nextCar) => {
    setSelectedCar(nextCar);
    onCar(nextCar);
    setOptionsError("");
    try {
      setRepairs(await fetchRepairs(nextCar.model));
    } catch (error) {
      setOptionsError(error.message);
    }
  };

  const addPhotos = (files) => {
    const next = [];
    for (const file of files) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return onError("Please use JPG, PNG or WebP photos");
      if (file.size > MAX_PHOTO) return onError("Each photo must be under 5 MB");
      next.push({ file, url: URL.createObjectURL(file) });
    }
    onError("");
    setPhotos((current) => [...current, ...next].slice(0, 3));
  };

  const send = () => {
    if (!text.trim() && !photos.length) return onError("Send a message or add a vehicle photo first");
    const outgoing = photos.map((photo) => photo.file);
    onSend(text.trim(), outgoing);
    setText("");
    setPhotos([]);
  };

  const activeCar = selectedCar || car;
  const showCars = !activeCar;
  return (
    <div
      className={`flex min-h-0 flex-1 flex-col gap-2 ${dragging ? "rounded-3xl ring-2 ring-primary/50 ring-offset-2" : ""}`}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={(event) => { if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
      onDrop={(event) => { event.preventDefault(); setDragging(false); addPhotos([...event.dataTransfer.files].slice(0, 3 - photos.length)); }}
    >
      <div className="min-h-0 flex-1 overflow-y-auto rounded-3xl bg-white p-3">
        <div className="space-y-2">
          {messages.length === 0 && <p className="rounded-2xl bg-paper px-3 py-2 text-sm">Choose a common repair below, or ask me anything with a photo or message.</p>}
          {messages.map((item, index) => (
            <p key={`${item.role}-${index}`} className={item.role === "user" ? "text-right" : "text-left"}>
              <span className={`inline-block max-w-[90%] rounded-2xl px-3 py-2 text-sm ${item.pending ? "animate-pulse bg-paper text-muted" : item.role === "user" ? "bg-[var(--tint)]" : "bg-paper"}`}>
                {item.images?.length > 0 && <span className="mb-2 flex gap-1.5">{item.images.map((image) => <button key={image} type="button" onClick={() => setLightbox(image)} className="overflow-hidden rounded-xl" aria-label="View vehicle photo"><img src={image} alt="Vehicle sent in chat" className="h-20 w-20 object-cover transition hover:scale-105" /></button>)}</span>}
                {item.text}
              </span>
            </p>
          ))}
          {result && <div className="rounded-3xl bg-paper p-2 md:hidden"><RepairResult result={result} pos={pos} /></div>}
        </div>

        <div className="mt-3 border-t border-line pt-3">
          {showCars ? (
            <>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Choose your car</p>
              <div className="flex flex-wrap gap-1.5">
                {cars.map((item) => <button key={item.model} type="button" onClick={() => chooseCar(item)} className="rounded-full border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink">{item.brand} {item.model}</button>)}
              </div>
            </>
          ) : (
            <>
              <div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wide text-muted">Common repairs for {activeCar.brand} {activeCar.model}</p><button type="button" onClick={() => { setSelectedCar(null); setRepairs(null); onCar(null); }} className="flex shrink-0 items-center gap-1 text-xs font-semibold underline"><LuChevronLeft size={14} /> Change</button></div>
              <div className="flex flex-wrap gap-1.5">
                {repairs?.map((repair) => <button key={repair.slug} type="button" disabled={busy} onClick={() => onPick(activeCar, repair)} className="rounded-2xl border border-line bg-paper px-3 py-2 text-left text-xs font-semibold text-ink disabled:opacity-40">{repair.repair}</button>)}
              </div>
            </>
          )}
          {optionsError && <p className="mt-2 text-xs text-ink">{optionsError}</p>}
          <p className="mt-3 text-center text-xs text-muted">Not listed? Ask AutoDoctor below — that uses image analysis and web research.</p>
        </div>
      </div>

      <div
        className="shrink-0 rounded-3xl bg-white p-3 shadow-[0_-4px_20px_rgba(23,35,31,0.08)]"
      >
        {photos.length > 0 && <div className="mb-2 flex gap-2 overflow-x-auto">{photos.map((photo) => <div key={photo.url} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl"><button type="button" onClick={() => setLightbox(photo.url)} className="h-full w-full" aria-label="View vehicle photo"><img src={photo.url} alt="Vehicle upload preview" className="h-full w-full object-cover" /></button><button type="button" onClick={() => { URL.revokeObjectURL(photo.url); setPhotos((items) => items.filter((item) => item.url !== photo.url)); }} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-ink" aria-label="Remove photo"><LuX size={12} /></button></div>)}</div>}
        <div className="flex items-end gap-2">
          <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--tint)] text-ink" title="Add up to 3 photos">
            <LuCamera size={20} aria-hidden="true" /><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { addPhotos([...event.target.files].slice(0, 3)); event.target.value = ""; }} className="sr-only" />
          </label>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                if (!busy) send();
              }
            }}
            maxLength={1000}
            rows={1}
            placeholder={dragging ? "Drop photos here" : "Ask about your vehicle..."}
            className="max-h-24 min-h-11 flex-1 resize-none rounded-2xl border border-transparent bg-paper px-3 py-3 text-base text-ink outline-none focus:border-primaryDark focus:ring-2 focus:ring-primary/30"
          />
          <button type="button" onClick={send} disabled={busy} className={`${primaryButton} !flex !h-11 !w-11 !items-center !justify-center !p-0`} aria-label="Send message"><LuSend size={17} aria-hidden="true" /></button>
        </div>
      </div>
      {lightbox && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label="Vehicle photo preview" onClick={() => setLightbox(null)}>
          <button type="button" onClick={() => setLightbox(null)} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink" aria-label="Close photo preview"><LuX size={22} /></button>
          <img src={lightbox} alt="Enlarged vehicle photo" className="max-h-[90vh] max-w-full rounded-3xl object-contain" onClick={(event) => event.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
