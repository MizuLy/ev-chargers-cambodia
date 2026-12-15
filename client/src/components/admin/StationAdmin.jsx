import { useCallback, useEffect, useState } from "react";
import { LuDownload, LuPencil, LuPlus, LuTrash2, LuUpload } from "react-icons/lu";
import { deleteStation, exportStations, listStations } from "../../api/admin";
import Dialog from "./Dialog";
import ImportDialog from "./ImportDialog";
import { KINDS } from "./kinds";
import StationForm from "./StationForm";
import { danger, iconButton, input, primary, secondary } from "./ui";

const PER_PAGE = 30;

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// list, add, edit, delete, import and export for one station kind
export default function StationAdmin({ kind, onError }) {
  const config = KINDS[kind];
  const [stations, setStations] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [file, setFile] = useState(null);
  const [version, setVersion] = useState(0); // bump to load the list again

  const fail = useCallback(
    (e) => {
      onError(e);
      setError(e.message);
    },
    [onError],
  );

  useEffect(() => {
    let active = true;
    listStations(kind)
      .then((list) => active && (setStations(list), setError("")))
      .catch((e) => active && fail(e));
    return () => {
      active = false;
    };
  }, [kind, version, fail]);

  const reload = (message) => {
    setNotice(message);
    setVersion((v) => v + 1);
  };

  const q = search.trim().toLowerCase();
  const found = (stations || []).filter((s) => !q || `${s.name} ${s.nameKm || ""} ${s.brand || ""}`.toLowerCase().includes(q));
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const current = Math.min(page, pages - 1);
  const shown = found.slice(current * PER_PAGE, (current + 1) * PER_PAGE);

  const exportCsv = () =>
    exportStations(kind)
      .then((blob) => download(blob, `${kind}-stations-${new Date().toISOString().slice(0, 10)}.csv`))
      .catch(fail);

  const remove = async () => {
    try {
      await deleteStation(kind, removing.id);
      reload(`Deleted ${removing.name}`);
    } catch (e) {
      fail(e);
    }
    setRemoving(null);
  };

  return (
    <section className="space-y-3 rounded-[28px] bg-white p-4 md:p-5">
      <div className="grid grid-cols-2 gap-2 md:flex md:items-center">
        <h2 className="col-span-2 font-display text-2xl font-bold md:mr-auto">{config.title}</h2>
        <label className={`${primary} col-span-2 cursor-pointer`}>
          <LuUpload aria-hidden="true" /> Import file
          <input
            type="file"
            accept=".csv,.json,.geojson"
            className="sr-only"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setNotice("");
              e.target.value = "";
            }}
          />
        </label>
        <button onClick={exportCsv} className={secondary}>
          <LuDownload aria-hidden="true" /> Export CSV
        </button>
        <button onClick={() => setEditing(config.empty)} className={secondary}>
          <LuPlus aria-hidden="true" /> Add
        </button>
      </div>

      <p className="text-sm text-muted">
        Import takes CSV, JSON or GeoJSON, including files exported from the PPI website. You see what will change before
        anything is saved.{" "}
        <button
          onClick={() => download(new Blob([`\uFEFF${config.template}`], { type: "text/csv" }), `${kind}-stations-template.csv`)}
          className="block min-h-11 font-semibold text-ink underline"
        >
          Download a CSV template
        </button>
      </p>

      <input
        type="search"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(0);
        }}
        placeholder="Search by name"
        aria-label="Search by name"
        className={input}
      />

      {notice && <p role="status" className="rounded-2xl bg-primaryTint px-4 py-2 text-sm font-semibold">{notice}</p>}
      {error && <p role="alert" className="rounded-2xl bg-[#FDECEE] px-4 py-2 text-sm">{error}</p>}

      {!stations && !error && <p className="text-sm text-muted">Loading…</p>}
      {stations && (
        <>
          <ul className="divide-y divide-line">
            {shown.map((s) => (
              <li key={s.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug">{s.name}</p>
                  <p className="truncate text-xs text-muted">{config.detail(s)}</p>
                </div>
                <button onClick={() => setEditing(s)} aria-label={`Edit ${s.name}`} className={iconButton}>
                  <LuPencil aria-hidden="true" />
                </button>
                <button onClick={() => setRemoving(s)} aria-label={`Delete ${s.name}`} className={iconButton}>
                  <LuTrash2 aria-hidden="true" />
                </button>
              </li>
            ))}
            {!shown.length && (
              <li className="py-6 text-center text-sm text-muted">
                {q ? "No stations match that name." : "No stations yet. Import a file to add them."}
              </li>
            )}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>{found.length} stations</span>
            {pages > 1 && (
              <span className="flex items-center gap-2">
                <button onClick={() => setPage(current - 1)} disabled={!current} className={secondary}>
                  Previous
                </button>
                {current + 1} / {pages}
                <button onClick={() => setPage(current + 1)} disabled={current >= pages - 1} className={secondary}>
                  Next
                </button>
              </span>
            )}
          </div>
        </>
      )}

      {file && (
        <ImportDialog
          kind={kind}
          file={file}
          onError={onError}
          onClose={() => setFile(null)}
          onDone={(r) => {
            setFile(null);
            reload(`Added ${r.added}, updated ${r.updated}, unchanged ${r.unchanged}${r.removed ? `, removed ${r.removed}` : ""}`);
          }}
        />
      )}
      {editing && (
        <StationForm
          kind={kind}
          fields={config.fields}
          station={editing}
          onError={onError}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload("Station saved");
          }}
        />
      )}
      {removing && (
        <Dialog
          title={`Delete ${removing.name}?`}
          onClose={() => setRemoving(null)}
          footer={
            <>
              <button onClick={() => setRemoving(null)} className={secondary}>
                Keep it
              </button>
              <button onClick={remove} className={danger}>
                Delete
              </button>
            </>
          }
        >
          <p className="text-sm">This removes the station from the map for good.</p>
        </Dialog>
      )}
    </section>
  );
}
