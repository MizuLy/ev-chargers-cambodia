// Ported from the PPI Official Website (server/utils). Keep the matching rules the same.
const { z } = require("zod");
const { parseCsv } = require("./csv");
const { badFile: createError } = require("./errors");
const EV_CSV_HEADER = "name,lat,lng,plugs,open24h,hours,google_place_id,osm_id,operator,charger_type,power_kw,price_khr_per_kwh";
const optionalText = (max = 500) => z.preprocess(
  (v) => String(v ?? "").trim().replace(/^'(?=[=+\-@])/, "") || null,
  z.string().max(max, "a text field is too long").nullable()
);
const optionalNumber = z.preprocess(
  (v) => v === null || v === void 0 || String(v).trim() === "" ? null : Number(v),
  z.number({ error: "a number field is not a number" }).nonnegative().nullable()
);
const rowSchema = z.object({
  name: z.string().trim().min(1, "name is empty"),
  lat: z.number({ error: "latitude is not a number" }).min(-90, "latitude must be between -90 and 90").max(90, "latitude must be between -90 and 90"),
  lng: z.number({ error: "longitude is not a number" }).min(-180, "longitude must be between -180 and 180").max(180, "longitude must be between -180 and 180"),
  connectors: z.array(z.enum(["GBT_DC", "CCS2"])),
  // null when the file does not say: an import then keeps what is stored
  open24h: z.boolean().nullable(),
  hoursText: optionalText(),
  googlePlaceId: optionalText(64),
  osmId: optionalText(40),
  operator: optionalText(),
  chargerType: optionalText(20),
  powerKw: optionalNumber,
  priceKhrPerKwh: optionalNumber
});
const EV_UPDATE_FIELDS = ["connectors", "open24h", "hoursText", "operator", "chargerType", "powerKw", "priceKhrPerKwh"];
const ALLOWED = ["GBT_DC", "CCS2"];
function parsePlugs(raw) {
  const parts = Array.isArray(raw) ? raw.map(String) : String(raw ?? "").toUpperCase().replace(/GB[/-]T/g, "GBT_DC").split(/[;|,/]/);
  const out = /* @__PURE__ */ new Set();
  for (const part of parts) {
    const plug = part.trim().toUpperCase().replace(/^GB[/-]T$/, "GBT_DC");
    if (ALLOWED.includes(plug)) out.add(plug);
  }
  return [...out];
}
const OPEN_24H_TEXT = ["24/7", "24hrs", "24 hrs", "24h", "24 hours", "open 24 hours"];
const isOpen24hText = (text) => OPEN_24H_TEXT.includes(text.trim().toLowerCase());
const toBool = (v) => ["yes", "true", "1", "y"].includes(String(v ?? "").trim().toLowerCase());
const toNumber = (v) => typeof v === "number" ? v : String(v ?? "").trim() === "" ? NaN : Number(v);
function fromCsv(text) {
  const rows = parseCsv(text.replace(/^﻿/, ""));
  if (rows.length < 2) throw createError({ statusCode: 400, statusMessage: "The CSV has no data rows" });
  const header = rows[0].map((h) => h.trim().toLowerCase());
  if (!["name", "lat", "lng"].every((h) => header.includes(h))) {
    throw createError({ statusCode: 400, statusMessage: "The CSV must have the columns: name, lat, lng" });
  }
  return rows.slice(1).map((r) => {
    const at = (name) => header.includes(name) ? (r[header.indexOf(name)] ?? "").trim() : "";
    return {
      name: at("name"),
      lat: at("lat"),
      lng: at("lng"),
      plugs: at("plugs"),
      open24h: at("open24h"),
      hours: at("hours"),
      googlePlaceId: at("google_place_id"),
      osmId: at("osm_id"),
      operator: at("operator"),
      chargerType: at("charger_type"),
      powerKw: at("power_kw"),
      price: at("price_khr_per_kwh")
    };
  });
}
function fromJson(value) {
  const read = (p, lat, lng) => ({
    name: p["Location Name"] ?? p.name,
    lat: lat ?? p.Latitude ?? p.lat ?? p.latitude,
    lng: lng ?? p.Longitude ?? p.lng ?? p.longitude,
    plugs: p["Plug Types"] ?? p.connectors ?? p.plugs,
    open24h: p.open24h ?? p.open_24h,
    // Google gives a list of days: "Monday: Open 24 hours", ...
    hours: Array.isArray(p.hours) ? p.hours.join("; ") : p["Operation Time"] ?? p.hoursText ?? p.hours,
    googlePlaceId: p["Google Place ID"] ?? p.place_id ?? p.googlePlaceId,
    osmId: p["OSM ID"] ?? p.osmId,
    operator: p.Operator ?? p.operator,
    chargerType: p["Charger Type"] ?? p.chargerType,
    powerKw: p["Power kW"] ?? p.powerKw,
    price: p["Price KHR per kWh"] ?? p.priceKhrPerKwh
  });
  if (value && Array.isArray(value.features)) {
    return value.features.map((f) => {
      const [lng, lat] = f?.geometry?.coordinates || [];
      return read(f?.properties || {}, lat, lng);
    });
  }
  if (Array.isArray(value)) return value.map((s) => read(s || {}, void 0, void 0));
  throw createError({ statusCode: 400, statusMessage: 'Unrecognised file: expected GeoJSON (with "features"), a JSON array, or a CSV' });
}
function parseEvStationFile(data, filename) {
  const text = data.toString("utf8");
  let raw;
  if (/\.csv$/i.test(filename)) {
    raw = fromCsv(text);
  } else {
    let json;
    try {
      json = JSON.parse(text.replace(/^﻿/, ""));
    } catch {
      throw createError({ statusCode: 400, statusMessage: "That file is not valid JSON or CSV" });
    }
    raw = fromJson(json);
  }
  const rows = [];
  const errors = [];
  raw.forEach((r, i) => {
    const hoursText = String(r.hours ?? "").trim();
    const explicit = r.open24h !== void 0 && r.open24h !== null && r.open24h !== "";
    const parsed = rowSchema.safeParse({
      name: String(r.name ?? "").trim(),
      lat: toNumber(r.lat),
      lng: toNumber(r.lng),
      connectors: parsePlugs(r.plugs),
      open24h: explicit ? typeof r.open24h === "boolean" ? r.open24h : toBool(r.open24h) : hoursText ? isOpen24hText(hoursText) || /open 24 hours/i.test(hoursText) : null,
      hoursText,
      googlePlaceId: r.googlePlaceId,
      osmId: r.osmId,
      operator: r.operator,
      chargerType: r.chargerType,
      powerKw: r.powerKw,
      priceKhrPerKwh: r.price
    });
    if (parsed.success) rows.push({ ...parsed.data, row: i + 1 });
    else errors.push({ row: i + 1, name: String(r.name ?? ""), reason: parsed.error.issues[0]?.message || "invalid" });
  });
  return { rows, errors };
}

module.exports = { EV_CSV_HEADER, EV_UPDATE_FIELDS, parseEvStationFile };
