import { useEffect, useState } from "react";
import { importDataset } from "../../api/admin";
import Dialog from "./Dialog";
import { primary, secondary } from "./ui";

// A dry run first shows what the file would do; nothing is saved until "Import" is pressed.
export default function DataImportDialog({ set, file, onClose, onDone, onError }) {
  const [preview, setPreview] = useState(null); // the summary, or { error }
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    importDataset(set, file, { dryRun: true })
      .then((s) => active && setPreview(s))
      .catch((e) => {
        if (!active) return;
        onError(e);
        setPreview({ error: e.message });
      });
    return () => {
      active = false;
    };
  }, [set, file, onError]);

  const s = preview && !preview.error ? preview : null;

  const confirm = async () => {
    setSaving(true);
    try {
      onDone(await importDataset(set, file, { dryRun: false }));
    } catch (e) {
      onError(e);
      setPreview({ error: e.message });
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
          <button onClick={confirm} disabled={saving || !s || !(s.added || s.updated)} className={primary}>
            {saving ? "Importing…" : "Import"}
          </button>
        </>
      }
    >
      {!preview && <p className="text-sm text-muted">Reading the file…</p>}
      {preview?.error && <p className="rounded-2xl bg-[#FDECEE] p-3 text-sm">{preview.error}</p>}
      {s && (
        <div className="space-y-4 text-sm">
          <p className="text-muted">Preview only: nothing has been saved yet.</p>
          <dl className="grid grid-cols-3 gap-2">
            {[["New", s.added], ["Updated", s.updated], ["Unchanged", s.unchanged]].map(([label, n]) => (
              <div key={label} className="rounded-2xl bg-paper p-3">
                <dt className="text-muted">{label}</dt>
                <dd className="font-display text-2xl font-bold">{n}</dd>
              </div>
            ))}
          </dl>
          {!s.added && !s.updated && !s.skipped.length && <p className="text-muted">Everything in this file is already saved.</p>}
          {s.skipped.length > 0 && (
            <div>
              <h3 className="font-semibold">Skipped ({s.skipped.length})</h3>
              <p className="text-muted">Fix these rows in the file and import again.</p>
              <ul className="mt-2 max-h-56 divide-y divide-line overflow-y-auto rounded-2xl bg-paper px-3">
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
