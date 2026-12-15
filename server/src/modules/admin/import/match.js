// Ported from the PPI Official Website (server/utils). Keep the matching rules the same.
const MATCH_NAME_M = 30;
const MATCH_ANY_M = 15;
const DUPLICATE_M = 100;
function metresBetween(lat1, lng1, lat2, lng2) {
  const x = (lng2 - lng1) * Math.cos((lat1 + lat2) / 2 * Math.PI / 180);
  const y = lat2 - lat1;
  return Math.sqrt(x * x + y * y) * 111320;
}
const GENERIC_WORDS = /* @__PURE__ */ new Set([
  "the",
  "and",
  "of",
  "co",
  "ltd",
  "station",
  "stations",
  "gas",
  "petrol",
  "fuel",
  "oil",
  "filling",
  "service",
  "ev",
  "charging",
  "charger",
  "chargers",
  "charge",
  "electric",
  "vehicle",
  "point",
  "stop",
  "\u179F\u17D2\u1790\u17B6\u1793\u17B8\u1799",
  "\u179F\u17D2\u1790\u17B6\u1793\u17B8\u1799\u17CD"
]);
function nameWords(name) {
  return new Set(
    name.normalize("NFKC").toLowerCase().replace(/[​-‍﻿]/g, "").split(/[^\p{L}\p{N}\p{M}]+/u).filter((w) => w.length > 1 && !GENERIC_WORDS.has(w))
  );
}
function similarNames(a, b) {
  const wa = nameWords(a);
  const wb = nameWords(b);
  for (const w of wa) if (wb.has(w)) return true;
  const ja = [...wa].join("");
  const jb = [...wb].join("");
  return ja.length > 2 && jb.length > 2 && (ja.includes(jb) || jb.includes(ja));
}
function hasValue(v) {
  if (v === null || v === void 0) return false;
  if (typeof v === "string") return v.trim() !== "";
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "number") return Number.isFinite(v);
  return true;
}
function changedFields(stored, incoming, keys) {
  const patch = {};
  for (const key of keys) {
    const next = incoming[key];
    if (!hasValue(next)) continue;
    const before = stored[key];
    const same = Array.isArray(next) ? JSON.stringify([...before || []].map(String).sort()) === JSON.stringify([...next].map(String).sort()) : before === next;
    if (!same) patch[key] = next;
  }
  return patch;
}
const idsConflict = (a, b) => !!a.googlePlaceId && !!b.googlePlaceId && a.googlePlaceId !== b.googlePlaceId || !!a.osmId && !!b.osmId && a.osmId !== b.osmId;
function planStationImport(rows, stored, fields, reject, rename = true) {
  const plan = { inserts: [], updates: [], unchanged: 0, skipped: [], possibleDuplicates: [], matchedIds: /* @__PURE__ */ new Set() };
  const byGoogle = new Map(stored.filter((s) => s.googlePlaceId).map((s) => [s.googlePlaceId, s]));
  const byOsm = new Map(stored.filter((s) => s.osmId).map((s) => [s.osmId, s]));
  const pool = stored.map((s) => ({ ...s }));
  const claimedBy = /* @__PURE__ */ new Map();
  const seenIds = /* @__PURE__ */ new Map();
  const nearest = (row, maxM, ok) => {
    let best = null;
    const latSpan = maxM / 111320;
    for (const p of pool) {
      if (Math.abs(p.lat - row.lat) > latSpan) continue;
      const d = metresBetween(row.lat, row.lng, p.lat, p.lng);
      if (d <= maxM && (!best || d < best.d) && ok(p)) best = { p, d };
    }
    return best;
  };
  for (const row of rows) {
    const idKeys = [row.googlePlaceId && `g:${row.googlePlaceId}`, row.osmId && `o:${row.osmId}`].filter(Boolean);
    const repeat = idKeys.map((k) => seenIds.get(k)).find((n) => n !== void 0);
    if (repeat !== void 0) {
      plan.skipped.push({ row: row.row, name: row.name, reason: `Same ID as row ${repeat} of the file` });
      continue;
    }
    idKeys.forEach((k) => seenIds.set(k, row.row));
    const idMatch = row.googlePlaceId && byGoogle.get(row.googlePlaceId) || row.osmId && byOsm.get(row.osmId) || void 0;
    const reason = idMatch ? null : reject?.(row);
    if (reason) {
      plan.skipped.push({ row: row.row, name: row.name, reason });
      continue;
    }
    // the website matches on a similar name first; an exact name goes ahead of that here, or two neighbours with
    // near-identical names can swap places
    const free = (p) => p.id !== null && !claimedBy.has(p.id) && !idsConflict(p, row);
    const match = idMatch
      || nearest(row, MATCH_NAME_M, (p) => free(p) && p.name === row.name)?.p
      || nearest(row, MATCH_NAME_M, (p) => free(p) && similarNames(p.name, row.name))?.p
      || nearest(row, MATCH_ANY_M, free)?.p;
    const matched = match ? stored.find((s) => s.id === match.id) : void 0;
    if (matched) {
      const owner = claimedBy.get(matched.id);
      if (owner !== void 0) {
        plan.skipped.push({ row: row.row, name: row.name, reason: `Same station as row ${owner} of the file (${matched.name})` });
        continue;
      }
      claimedBy.set(matched.id, row.row);
      plan.matchedIds.add(matched.id);
      const patch = changedFields(matched, row, fields);
      if (row.googlePlaceId && !matched.googlePlaceId) patch.googlePlaceId = row.googlePlaceId;
      if (row.osmId && !matched.osmId) patch.osmId = row.osmId;
      if (rename && row.name !== matched.name) {
        patch.name = row.name;
        patch.ownName = matched.name;
      }
      if (Object.keys(patch).length) plan.updates.push({ id: matched.id, row: row.row, patch });
      else plan.unchanged++;
      continue;
    }
    const close = nearest(row, DUPLICATE_M, () => true);
    if (close) {
      plan.possibleDuplicates.push({
        row: row.row,
        name: row.name,
        lat: row.lat,
        lng: row.lng,
        nearName: close.p.name,
        nearId: close.p.id,
        distanceM: Math.round(close.d)
      });
      continue;
    }
    plan.inserts.push(row);
    pool.push({ id: null, name: row.name, lat: row.lat, lng: row.lng, googlePlaceId: row.googlePlaceId, osmId: row.osmId });
  }
  return plan;
}
function importSummary(plan, parseErrors, removed, dryRun) {
  return {
    dryRun,
    added: plan.inserts.length,
    updated: plan.updates.length,
    unchanged: plan.unchanged,
    removed,
    skipped: [...parseErrors, ...plan.skipped].sort((a, b) => a.row - b.row),
    possibleDuplicates: plan.possibleDuplicates
  };
}

module.exports = { MATCH_NAME_M, MATCH_ANY_M, DUPLICATE_M, metresBetween, nameWords, similarNames, hasValue, changedFields, planStationImport, importSummary };
