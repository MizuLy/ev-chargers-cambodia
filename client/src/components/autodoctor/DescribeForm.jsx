import { useState } from "react";
import { LuCamera, LuX } from "react-icons/lu";
import { primaryButton } from "./styles";

const MAX_PHOTO = 5 * 1024 * 1024;
// the AI path for cars or problems the list does not cover: a photo (tap, pick or drag) and/or a short description
export default function DescribeForm({ busy, car, onSubmit, onError }) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState(null);
  const [dragging, setDragging] = useState(false);

  const acceptFile = (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return onError("Please use a JPG, PNG or WebP photo");
    if (file.size > MAX_PHOTO) return onError("Photo must be under 5 MB");
    onError("");
    setPhoto({ file, url: URL.createObjectURL(file) });
  };

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    acceptFile(file);
  };

  const dropPhoto = (e) => {
    e.preventDefault();
    setDragging(false);
    acceptFile(e.dataTransfer.files?.[0]);
  };

  return (
    <>
      <h2 className="text-sm font-semibold text-muted">{car ? "Problem not listed? Snap or describe it." : "Not listed? Snap a photo or describe it."}</h2>
      <div className="flex gap-3">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={dropPhoto}
          title="Take a photo, pick one, or drag one here"
          className={`relative flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-3xl border-2 border-dashed border-ink/25 text-center text-ink transition md:h-36 md:w-36 ${
            dragging ? "bg-[var(--tint)] ring-4 ring-ink/30" : "bg-[var(--tint)]"
          }`}
        >
          {photo ? (
            <img src={photo.url} alt="Your photo" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <>
              <LuCamera size={28} aria-hidden="true" />
              <span className="px-2 text-xs font-semibold leading-tight">
                {dragging ? "Drop it" : "Add photo"}
              </span>
            </>
          )}
          <input type="file" accept="image/*" capture="environment" onChange={pickPhoto} className="sr-only" />
        </label>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Or describe it, for example: Prius rear bumper scratch"
            className="min-h-0 w-full flex-1 resize-none rounded-3xl border border-transparent bg-white px-4 py-3 text-sm text-ink outline-none focus:border-ink md:bg-paper"
          />
          {photo && (
            <button
              type="button"
              onClick={() => setPhoto(null)}
              className="flex items-center gap-1 self-start text-xs font-semibold text-ink underline"
            >
              <LuX aria-hidden="true" /> Remove photo
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSubmit(text.trim(), photo?.file)}
        disabled={busy}
        className={primaryButton}
      >
        {busy ? "Checking…" : "Check fair price"}
      </button>
    </>
  );
}
