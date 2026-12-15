import { useEffect, useState } from "react";
import { importStations } from "../../api/admin";
import Dialog from "./Dialog";
import { danger, primary, secondary } from "./ui";

const mapLink = (d) => `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}`;

// First a dry run shows what the file would do; nothing is saved until "Import" is pressed.
export default function ImportDialog({ kind, file, onClose, onDone, onError }) {
  const [removeMissing, setRemoveMissing] = useState(false);
  const [preview, setPreview] = useState(null); // { removeMissing, summary } or { removeMissing, error }
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    importStations(kind, file, { dryRun: true, removeMissing })
      .then((summary) => active && setPreview({ removeMissing, summary }))
      .catch((e) => {
        if (!active) return;
        onError(e);
        setPreview({ removeMissing, error: e.message });
      });
    return () => {
      active = false;
    };
  }, [kind, file, removeMissing, onError]);

  const current = preview?.removeMissing === removeMissing ? preview : null; // ignore a stale preview
  const s = current?.summary;

  const confirm = async () => {
    setSaving(true);
    try {
      onDone(await importStations(kind, file, { dryRun: false, removeMissing }));
    } catch (e) {
      onError(e);
      setPreview({ removeMissing, error: e.message });
      setSaving(false);
    }
  };

  return (
    <Dialog
      title={`Import ${file.name}`}
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose} className={secondary}>
            Cancel
          </button>
          <button
            onClick={confirm}
            disabled={saving || !s || !(s.added || s.updated || s.removed)}
            className={s?.removed ? danger : primary}
          >
            {saving ? "Importing…" : s?.removed ? `Import and remove ${s.removed}` : "Import"}
          </button>
        </>
      }
    >
      {!current && <p className="text-sm text-muted">Reading the file…</p>}
      {current?.error && <p className="rounded-2xl bg-[#FDECEE] p-3 text-sm">{current.error}</p>}
      {s && (
        <div className="space-y-4 text-sm">
          <p className="text-muted">Preview only: nothing has been saved yet.</p>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[["New", s.added], ["Updated", s.updated], ["Unchanged", s.unchanged], ["Removed", s.removed]].map(([label, n]) => (
              <div key={label} className={`rounded-2xl p-3 ${label === "Removed" && n ? "bg-[#FDECEE]" : "bg-paper"}`}>
                <dt className="text-muted">{label}</dt>
                <dd className="font-display text-2xl font-bold">{n}</dd>
              </div>
            ))}
          </dl>

          <label className="flex items-start gap-3 py-1">
            <input type="checkbox" checked={removeMissing} onChange={(e) => setRemoveMissing(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
            <span>
              <span className="font-semibold">Also remove stations that are not in this file</span>
              <span className="block text-muted">
                Deletes every stored station the file does not match, including ones added by hand. Export a CSV first
                if you want a backup.
              </span>
            </span>
          </label>

          {s.possibleDuplicates.length > 0 && (
            <div>
              <h3 className="font-semibold">Possible duplicates, not added ({s.possibleDuplicates.length})</h3>
              <p className="text-muted">Within 100 m of a station that already exists. Add any real ones by hand.</p>
              <ul className="mt-2 max-h-48 divide-y divide-line overflow-y-auto rounded-2xl bg-paper px-3">
                {s.possibleDuplicates.map((d) => (
                  <li key={d.row} className="py-2">
                    <span className="text-muted">Row {d.row}</span> <span className="font-semibold">{d.name}</span>
                    <span className="text-muted"> is {d.distanceM} m from {d.nearName} </span>
                    <a href={mapLink(d)} target="_blank" rel="noreferrer" className="underline">
                      Map
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {s.skipped.length > 0 && (
            <div>
              <h3 className="font-semibold">Skipped ({s.skipped.length})</h3>
              <ul className="mt-2 max-h-48 divide-y divide-line overflow-y-auto rounded-2xl bg-paper px-3">
                {s.skipped.map((r) => (
                  <li key={r.row} className="py-2">
                    <span className="text-muted">Row {r.row}</span> <span className="font-semibold">{r.name || "(no name)"}</span>
                    <span className="text-muted"> · {r.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
