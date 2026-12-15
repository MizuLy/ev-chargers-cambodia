// Ported from the PPI Official Website (server/utils). Keep the matching rules the same.
const { z } = require("zod");
const { parseCsv } = require("./csv");
const { badFile: createError } = require("./errors");
const GAS_CSV_HEADER = "osm_id,google_place_id,name,name_km,brand,operator,lat,lng,fuel_types,hours,phone,address,needs_review";
const optionalText = (max = 500) => z.preprocess(
  (v) => String(v ?? "").trim().replace(/^'(?=[=+\-@])/, "") || null,
  z.string().max(max, "a text field is too long").nullable()
);
const gasStationSchema = z.object({
  name: z.string().trim().min(1, "name is empty"),
  nameKm: optionalText(),
  brand: optionalText(60),
  operator: optionalText(),
  lat: z.number({ error: "latitude is not a number" }).min(-90, "latitude out of range").max(90, "latitude out of range"),
  lng: z.number({ error: "longitude is not a number" }).min(-180, "longitude out of range").max(180, "longitude out of range"),
  fuelTypes: z.array(z.string()),
  hoursText: optionalText(),
  phone: optionalText(60),
  address: optionalText(),
  needsReview: z.boolean()
});
const importSchema = gasStationSchema.extend({
  osmId: optionalText(40),
  googlePlaceId: optionalText(64)
}).refine((r) => r.osmId || r.googlePlaceId, "no OSM ID or Google Place ID");
const GAS_UPDATE_FIELDS = ["nameKm", "brand", "operator", "fuelTypes", "hoursText", "phone", "address"];
const FUEL_WORDS = /\b(gas|petrol|petroleum|oil|fuel|lpg|diesel|depot|station|pump|tela|caltex|total|totalenergies|ptt|sokimex|shell|esso|bvm|lhr|ppc|lim long)\b/i;
const FUEL_WORDS_KM = /ស្ថានី|ប្រេង|សាំង|ឥន្ធនៈ|ដេប៉ូ|ឧស្ម័ន|ហ្គាស|តេលា|កាល់តិច|សូគីម៉ិច|តូតាល់/;
function looksLikeFuelStation(name) {
  const n = name.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\./g, "");
  return FUEL_WORDS.test(n) || FUEL_WORDS_KM.test(n);
}
const rejectGasRow = (r) => r.googlePlaceId && !r.osmId && !looksLikeFuelStation(r.name) ? "Google-only place whose name has no fuel word" : null;
const toNumber = (v) => typeof v === "number" ? v : String(v ?? "").trim() === "" ? NaN : Number(v);
const toBool = (v) => ["yes", "true", "1", "y"].includes(String(v ?? "").trim().toLowerCase());
const toList = (v) => (Array.isArray(v) ? v.map(String) : String(v ?? "").split(/[;/|,]/)).map((s) => s.trim()).filter(Boolean);
function fromGasCsv(text) {
  const rows = parseCsv(text.replace(/^﻿/, ""));
  const header = (rows[0] || []).map((h) => h.trim().toLowerCase());
  if (rows.length < 2 || !["name", "lat", "lng"].every((h) => header.includes(h))) {
    throw createError({ statusCode: 400, statusMessage: "The CSV needs data rows and the columns: name, lat, lng, and osm_id or google_place_id" });
  }
  return rows.slice(1).map((r) => {
    const at = (name) => header.includes(name) ? (r[header.indexOf(name)] ?? "").trim() : "";
    let osmId = at("osm_id");
    let googlePlaceId = at("google_place_id");
    if (osmId.startsWith("google/")) {
      googlePlaceId ||= osmId.slice(7);
      osmId = "";
    }
    if (osmId.startsWith("manual/")) osmId = "";
    return {
      osmId,
      googlePlaceId,
      name: at("name"),
      nameKm: at("name_km"),
      brand: at("brand"),
      operator: at("operator"),
      lat: at("lat"),
      lng: at("lng"),
      fuelTypes: at("fuel_types"),
      hoursText: at("hours"),
      phone: at("phone"),
      address: at("address"),
      needsReview: at("needs_review")
    };
  });
}
function fromGeoJson(text) {
  let json;
  try {
    json = JSON.parse(text.replace(/^﻿/, ""));
  } catch {
    throw createError({ statusCode: 400, statusMessage: "That file is not valid GeoJSON or CSV" });
  }
  if (!Array.isArray(json?.features)) {
    throw createError({ statusCode: 400, statusMessage: 'Expected a GeoJSON file with "features", or a CSV' });
  }
  return json.features.map((f) => {
    const p = f?.properties || {};
    const [lng, lat] = f?.geometry?.coordinates || [];
    return {
      osmId: p["OSM ID"] ?? p.osmId,
      googlePlaceId: p["Google Place ID"] ?? p.place_id ?? p.googlePlaceId,
      name: p["Location Name"] ?? p.name,
      nameKm: p["Name (Khmer)"] ?? p["name:km"],
      brand: p.Brand ?? p.brand,
      operator: p.Operator ?? p.operator,
      lat: lat ?? p.Latitude,
      lng: lng ?? p.Longitude,
      fuelTypes: p["Fuel Types"] ?? p.fuelTypes,
      hoursText: p["Operation Time"] ?? p.opening_hours,
      phone: p.Phone ?? p.phone,
      address: p.Address ?? p.address,
      needsReview: p["Needs Review"] ?? p.needsReview
    };
  });
}
function parseGasStationFile(data, filename) {
  const text = data.toString("utf8");
  const raw = /\.csv$/i.test(filename) ? fromGasCsv(text) : fromGeoJson(text);
  const rows = [];
  const errors = [];
  raw.forEach((r, i) => {
    const parsed = importSchema.safeParse({
      ...r,
      name: String(r.name ?? ""),
      lat: toNumber(r.lat),
      lng: toNumber(r.lng),
      fuelTypes: toList(r.fuelTypes),
      needsReview: typeof r.needsReview === "boolean" ? r.needsReview : toBool(r.needsReview)
    });
    if (parsed.success) rows.push({ ...parsed.data, row: i + 1 });
    else errors.push({ row: i + 1, name: String(r.name ?? ""), reason: parsed.error.issues[0]?.message || "invalid" });
  });
  return { rows, errors };
}

module.exports = { GAS_CSV_HEADER, gasStationSchema, GAS_UPDATE_FIELDS, looksLikeFuelStation, rejectGasRow, parseGasStationFile };
