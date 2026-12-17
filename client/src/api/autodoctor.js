import { API } from "../utils/api";

async function getJson(path) {
  const res = await fetch(`${API}${path}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

export const fetchCarModels = () => getJson("/api/autodoctor/car-models");

// photo is an optional File; pos is an optional [lat, lng]; car is the name the user picked, if any
export async function diagnoseRepair({ text, photo, pos, car }) {
  const form = new FormData();
  if (text) form.append("text", text);
  if (photo) form.append("photo", photo);
  if (car) form.append("car", car);
  if (pos) {
    form.append("lat", pos[0]);
    form.append("lng", pos[1]);
  }
  const res = await fetch(`${API}/api/autodoctor/diagnose`, { method: "POST", body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

export async function chatRepair({ message, photos = [], history = [], pos, car }) {
  const form = new FormData();
  if (message) form.append("message", message);
  if (car) form.append("car", car);
  form.append("history", JSON.stringify(history));
  photos.forEach((photo) => form.append("photos", photo));
  if (pos) {
    form.append("lat", pos[0]);
    form.append("lng", pos[1]);
  }
  const res = await fetch(`${API}/api/autodoctor/chat`, { method: "POST", body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

// year is the first year of the chosen range, e.g. "2013" for "2013-2015"
export const fetchCarValue = (model, year, condition) =>
  getJson(
    `/api/autodoctor/car-value?model=${encodeURIComponent(model)}&year=${encodeURIComponent(year)}&condition=${encodeURIComponent(condition)}`,
  );

export const fetchRepairs = (model) => getJson(`/api/autodoctor/repairs?model=${encodeURIComponent(model)}`);

// the tap-through check: a table price with no AI; pos is an optional [lat, lng]
export function quickCheck(model, repair, pos) {
  const qs = new URLSearchParams({ model, repair });
  if (pos) {
    qs.set("lat", pos[0]);
    qs.set("lng", pos[1]);
  }
  return getJson(`/api/autodoctor/quick-check?${qs}`);
}
