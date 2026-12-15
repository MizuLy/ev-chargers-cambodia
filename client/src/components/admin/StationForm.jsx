import { useState } from "react";
import { saveStation } from "../../api/admin";
import Dialog from "./Dialog";
import { input, primary, secondary } from "./ui";

const check = "flex min-h-11 items-center gap-3 text-sm";

export default function StationForm({ kind, fields, station, onClose, onSaved, onError }) {
  const [values, setValues] = useState(station);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    if (values.latitude === "" || values.longitude === "") return setError("Latitude and longitude are required");
    setSaving(true);
    setError("");
    try {
      const body = { ...values };
      for (const f of fields) {
        if (f.type === "list") body[f.key] = [body[f.key]].flat().join(";").split(";").map((s) => s.trim()).filter(Boolean);
      }
      await saveStation(kind, body);
      onSaved();
    } catch (err) {
      onError(err);
      setError(err.message);
      setSaving(false);
    }
  };

  const renderField = (f) => {
    if (f.type === "check") {
      return (
        <label key={f.key} className={`${check} font-semibold md:col-span-2`}>
          <input type="checkbox" checked={!!values[f.key]} onChange={(e) => set(f.key, e.target.checked)} className="h-5 w-5" />
          {f.label}
        </label>
      );
    }
    if (f.type === "checks") {
      const picked = values[f.key] || [];
      return (
        <fieldset key={f.key} className="flex flex-wrap gap-x-6 md:col-span-2">
          <legend className="text-sm font-semibold">{f.label}</legend>
          {f.options.map(([value, label]) => (
            <label key={value} className={check}>
              <input
                type="checkbox"
                checked={picked.includes(value)}
                onChange={(e) => set(f.key, e.target.checked ? [...picked, value] : picked.filter((x) => x !== value))}
                className="h-5 w-5"
              />
              {label}
            </label>
          ))}
        </fieldset>
      );
    }
    const value = f.type === "list" ? [values[f.key] || []].flat().join(";") : (values[f.key] ?? "");
    return (
      <label key={f.key} className="text-sm font-semibold">
        {f.label}
        <input
          type={f.type === "number" ? "number" : "text"}
          inputMode={f.type === "number" ? "decimal" : undefined}
          step="any"
          required={f.key === "name"}
          value={value}
          onChange={(e) => set(f.key, e.target.value)}
          className={`${input} mt-1 font-normal`}
        />
      </label>
    );
  };

  return (
    <Dialog
      title={station.id ? `Edit ${station.name}` : "Add a station"}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondary}>
            Cancel
          </button>
          <button type="submit" form="station-form" disabled={saving} className={primary}>
            {saving ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      <form id="station-form" onSubmit={submit} className="grid gap-3 md:grid-cols-2">
        {fields.map(renderField)}
      </form>
      {error && <p className="mt-3 rounded-2xl bg-[#FDECEE] p-3 text-sm">{error}</p>}
    </Dialog>
  );
}
