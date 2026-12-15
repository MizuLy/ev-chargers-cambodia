const fs = require("fs");
const path = require("path");

const BASE = "https://places.googleapis.com/v1";
const FIELDS = ["id", "displayName", "location", "regularOpeningHours", "evChargeOptions", "addressComponents"];

function headers(fieldMask) {
  if (!process.env.GOOGLE_API_KEY) throw new Error("GOOGLE_API_KEY is not set in server/.env");
  return {
    "Content-Type": "application/json",
    "X-Goog-Api-Key": process.env.GOOGLE_API_KEY,
    "X-Goog-FieldMask": fieldMask,
  };
}

// Returns Google's status and raw JSON so errors (e.g. key restrictions) are visible too.
async function searchNearby({ lat, lng, radius, type }) {
  const res = await fetch(`${BASE}/places:searchNearby`, {
    method: "POST",
    headers: headers(FIELDS.map((f) => `places.${f}`).join(",")),
    body: JSON.stringify({
      includedTypes: [type],
      maxResultCount: 20,
      locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius } },
    }),
  });
  return { status: res.status, data: await res.json() };
}

async function getDetails(placeId) {
  const res = await fetch(`${BASE}/places/${encodeURIComponent(placeId)}`, {
    headers: headers(FIELDS.join(",")),
  });
  return { status: res.status, data: await res.json() };
}

// --- Whole-of-Cambodia coverage -------------------------------------------------------------
// Nearby Search returns at most 20 places and allows a radius of at most 50 km, so the country is
// tiled with circles and the results are merged by place id. Dense cities get extra small circles.
const BOUNDS = { south: 10.3, north: 14.8, west: 102.3, east: 107.7 };
const COARSE_RADIUS = 50000;
const COARSE_STEP_KM = 70; // radius * sqrt(2): square-grid circles of this spacing leave no gaps
const CITIES = [
  { lat: 11.5564, lng: 104.9282 }, // Phnom Penh
  { lat: 13.3633, lng: 103.8564 }, // Siem Reap
  { lat: 10.6275, lng: 103.5222 }, // Sihanoukville
  { lat: 13.0957, lng: 103.2022 }, // Battambang
];
const CITY_RADIUS = 3000;
const CITY_STEP_KM = 4;
const TTL_MS = 24 * 60 * 60 * 1000;

function circles() {
  const out = [];
  const latStep = COARSE_STEP_KM / 111;
  for (let lat = BOUNDS.south; lat <= BOUNDS.north; lat += latStep) {
    const lngStep = COARSE_STEP_KM / (111 * Math.cos((lat * Math.PI) / 180));
    for (let lng = BOUNDS.west; lng <= BOUNDS.east; lng += lngStep) out.push({ lat, lng, radius: COARSE_RADIUS });
  }
  for (const c of CITIES) {
    for (const dy of [-1, 0, 1]) {
      for (const dx of [-1, 0, 1]) {
        out.push({
          lat: c.lat + (dy * CITY_STEP_KM) / 111,
          lng: c.lng + (dx * CITY_STEP_KM) / (111 * Math.cos((c.lat * Math.PI) / 180)),
          radius: CITY_RADIUS,
        });
      }
    }
  }
  return out;
}

const CONCURRENCY = 4;
const RETRY_WAITS_MS = [1000, 3000];
const MAX_RESULTS = 20;
const CACHE_DIR = path.join(__dirname, "../../../.cache");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const isDailyQuota = (msg) => /per day/i.test(msg);

// one circle, retried on transient errors (per-minute limits, 5xx, network); a daily quota error is not retried
async function searchCircle(c, type) {
  for (let attempt = 0; ; attempt++) {
    try {
      const { status, data } = await searchNearby({ ...c, type });
      if (status === 200) return data.places || [];
      throw new Error(data.error?.message || `HTTP ${status}`);
    } catch (e) {
      if (isDailyQuota(e.message) || attempt >= RETRY_WAITS_MS.length) throw e;
      await wait(RETRY_WAITS_MS[attempt]);
    }
  }
}

async function scanCambodia(type) {
  const list = circles();
  const found = new Map();
  const errors = [];
  const saturated = [];
  let quotaExceeded = false;
  let next = 0;
  async function worker() {
    while (next < list.length && !quotaExceeded) {
      const c = list[next++];
      try {
        const places = await searchCircle(c, type);
        if (places.length >= MAX_RESULTS) saturated.push(c);
        for (const p of places) found.set(p.id, p);
      } catch (e) {
        if (isDailyQuota(e.message)) quotaExceeded = true;
        errors.push({ ...c, message: e.message });
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  if (found.size === 0 && errors.length) throw new Error(errors[0].message);
  // keep only places Google itself says are in Cambodia (the grid also reaches Thailand, Vietnam and Laos)
  const places = [...found.values()]
    .filter((p) => (p.addressComponents || []).some((c) => c.types?.includes("country") && c.shortText === "KH"))
    .map(({ addressComponents, ...rest }) => rest); // drop the bulky address data after checking it
  return {
    scannedAt: new Date().toISOString(),
    places,
    calls: list.length,
    failedCalls: errors.length,
    errors,
    saturated,
    partial: quotaExceeded || errors.length > 0,
    quotaExceeded,
  };
}

// Results are kept on disk so a server restart (nodemon reloads on every save) does not rescan.
const cacheFile = (type) => path.join(CACHE_DIR, `places-${type.replace(/[^a-z_]/gi, "")}.json`);

function readDiskCache(type) {
  try {
    const data = JSON.parse(fs.readFileSync(cacheFile(type), "utf8"));
    return Date.now() - Date.parse(data.scannedAt) < TTL_MS ? data : null;
  } catch {
    return null;
  }
}

const inFlight = {}; // type -> promise, so two page loads at once share one scan

async function coverCambodia(type, { refresh = false } = {}) {
  if (!refresh) {
    const cached = readDiskCache(type);
    if (cached) return { ...cached, fromCache: true };
  }
  if (!inFlight[type]) {
    inFlight[type] = scanCambodia(type)
      .then((data) => {
        if (!data.quotaExceeded) {
          fs.mkdirSync(CACHE_DIR, { recursive: true });
          fs.writeFileSync(cacheFile(type), JSON.stringify(data));
        }
        return { ...data, fromCache: false };
      })
      .finally(() => delete inFlight[type]);
  }
  return inFlight[type];
}

module.exports = { searchNearby, getDetails, coverCambodia };
