// Import and export of the AutoDoctor tables (car values, repair prices, partner garages).
// Files use the same field names as the JSON seed files in server/data, so those import as they are.
// Imported rows are real data (placeholder false) unless the file says otherwise.
const { prisma } = require("../../libs/prisma");
const { parseCsv } = require("./import/csv");
const crypto = require("crypto");

const MAX_ROWS = 5000;
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

// ---- reading cells ----
// a leading ' was added on export so Excel does not run the cell as a formula
const unquote = (s) => (/^'[=+\-@]/.test(s) ? s.slice(1) : s);
const cellText = (raw, field) => unquote(String(raw[field] ?? "").trim());

const text = (raw, field, max = 120) => {
  const s = cellText(raw, field);
  if (!s) throw new Error(`${field} is missing`);
  if (s.length > max) throw new Error(`${field} is longer than ${max} characters`);
  return s;
};
const optionalText = (raw, field, max = 60) => cellText(raw, field).slice(0, max);
const optionalNumber = (raw, field, min, max, what) => {
  if (!cellText(raw, field)) return null;
  return number(raw, field, min, max, what);
};
const normalizePhone = (value) => String(value || "").replace(/\s*[,/;]\s*/g, " / ").replace(/\s{2,}/g, " ").trim();

const dollars = (raw, field) => {
  const s = cellText(raw, field).replace(/[,$\s]/g, "");
  if (!/^\d{1,7}$/.test(s)) throw new Error(`${field} must be a whole number of dollars`);
  return Number(s);
};

const number = (raw, field, min, max, what) => {
  const s = cellText(raw, field);
  const n = s === "" ? NaN : Number(s);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${field} must be ${what}`);
  return n;
};

const flag = (raw, field, fallback) => {
  const v = raw[field];
  if (v === undefined || v === null || String(v).trim() === "") return fallback;
  if (typeof v === "boolean") return v;
  const s = String(v).trim().toLowerCase();
  if (["true", "yes", "y", "1"].includes(s)) return true;
  if (["false", "no", "n", "0"].includes(s)) return false;
  throw new Error(`${field} must be true or false`);
};

const range = (lo, hi, loName, hiName) => {
  if (lo > hi) throw new Error(`${loName} is higher than ${hiName}`);
};

// ---- the three tables ----
const SETS = {
  "car-values": {
    label: "Used-car values",
    model: () => prisma.usedCarValue,
    orderBy: [{ brand: "asc" }, { model: "asc" }, { yearFrom: "asc" }],
    header: ["brand", "model", "year", "market_min_usd", "market_max_usd", "placeholder"],
    example: ["Toyota", "Prius", "2010-2012", 12500, 15500, "false"],
    fields: ["marketMinUsd", "marketMaxUsd", "placeholder"],
    parse(raw) {
      const brand = text(raw, "brand", 60);
      const model = text(raw, "model", 60);
      const m = /^(\d{4})(?:\s*(?:-|–|to)\s*(\d{4}))?$/i.exec(cellText(raw, "year"));
      if (!m) throw new Error('year must look like 2010-2012 (or just 2015)');
      const yearFrom = Number(m[1]);
      const yearTo = Number(m[2] ?? m[1]);
      if (yearFrom < 1980 || yearTo > 2035 || yearFrom > yearTo) throw new Error("year range is not valid");
      const marketMinUsd = dollars(raw, "market_min_usd");
      const marketMaxUsd = dollars(raw, "market_max_usd");
      range(marketMinUsd, marketMaxUsd, "market_min_usd", "market_max_usd");
      return {
        key: [brand, model, yearFrom, yearTo].join("|"),
        label: `${brand} ${model} ${yearFrom}-${yearTo}`,
        where: { brand_model_yearFrom_yearTo: { brand, model, yearFrom, yearTo } },
        identity: { brand, model, yearFrom, yearTo },
        data: { marketMinUsd, marketMaxUsd, placeholder: flag(raw, "placeholder", false) },
      };
    },
    keyOf: (r) => [r.brand, r.model, r.yearFrom, r.yearTo].join("|"),
    toRow: (r) => ({
      brand: r.brand,
      model: r.model,
      year: r.yearFrom === r.yearTo ? String(r.yearFrom) : `${r.yearFrom}-${r.yearTo}`,
      market_min_usd: r.marketMinUsd,
      market_max_usd: r.marketMaxUsd,
      placeholder: r.placeholder,
    }),
  },

  repairs: {
    label: "Repair prices",
    model: () => prisma.repairBenchmark,
    orderBy: [{ slug: "asc" }, { severity: "asc" }],
    header: ["id", "car", "repair", "severity", "fair_min_usd", "fair_max_usd", "overcharge_above_usd", "models", "placeholder"],
    example: ["bumper-repaint", "Toyota Prius (2010-2015)", "Bumper scratch and repaint", "minor", 35, 50, 55, "Prius", "false"],
    fields: ["car", "repair", "fairMinUsd", "fairMaxUsd", "overchargeAboveUsd", "models", "placeholder"],
    parse(raw) {
      const slug = text(raw, "id", 80);
      if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error("id may only use lowercase letters, numbers and dashes");
      const severity = cellText(raw, "severity").toUpperCase();
      if (!["MINOR", "MODERATE", "MAJOR"].includes(severity)) throw new Error("severity must be minor, moderate or major");
      const fairMinUsd = dollars(raw, "fair_min_usd");
      const fairMaxUsd = dollars(raw, "fair_max_usd");
      const overchargeAboveUsd = dollars(raw, "overcharge_above_usd");
      range(fairMinUsd, fairMaxUsd, "fair_min_usd", "fair_max_usd");
      range(fairMaxUsd, overchargeAboveUsd, "fair_max_usd", "overcharge_above_usd");
      const models = (Array.isArray(raw.models) ? raw.models : cellText(raw, "models").split(/[;|]/))
        .map((m) => String(m).trim())
        .filter(Boolean);
      return {
        key: `${slug}|${severity}`,
        label: `${slug} (${severity.toLowerCase()})`,
        where: { slug_severity: { slug, severity } },
        identity: { slug, severity },
        data: {
          car: text(raw, "car", 120),
          repair: text(raw, "repair", 160),
          fairMinUsd,
          fairMaxUsd,
          overchargeAboveUsd,
          models,
          placeholder: flag(raw, "placeholder", false),
        },
      };
    },
    keyOf: (r) => `${r.slug}|${r.severity}`,
    toRow: (r) => ({
      id: r.slug,
      car: r.car,
      repair: r.repair,
      severity: r.severity.toLowerCase(),
      fair_min_usd: r.fairMinUsd,
      fair_max_usd: r.fairMaxUsd,
      overcharge_above_usd: r.overchargeAboveUsd,
      models: r.models,
      placeholder: r.placeholder,
    }),
  },

  garages: {
    label: "Partner garages",
    model: () => prisma.partnerGarage,
    orderBy: [{ province: "asc" }, { name: "asc" }],
    header: ["type", "province", "name", "address", "phone", "map_url", "lat", "lng", "visible"],
    example: ["garage", "Phnom Penh", "Garage name", "Street address", "012 345 678", "https://maps.google.com/...", 11.5761, 104.8986, "yes"],
    fields: ["type", "province", "name", "address", "phone", "mapUrl", "latitude", "longitude", "visible"],
    parse(raw) {
      const type = text(raw, "type", 40);
      const province = text(raw, "province", 100);
      const name = cellText(raw, "name") || cellText(raw, "name_en");
      if (!name) throw new Error("name is missing");
      if (name.length > 160) throw new Error("name is longer than 160 characters");
      const address = optionalText(raw, "address", 300) || optionalText(raw, "address_en", 300) || null;
      const rawPhone = optionalText(raw, "phone", 120);
      const phone = normalizePhone(rawPhone) || null;
      const mapUrl = optionalText(raw, "map_url", 500) || null;
      const identityText = [type, province, name, address || "", rawPhone || "", mapUrl || ""].join("|").toLowerCase();
      const code = `csv_${crypto.createHash("sha1").update(identityText).digest("hex")}`;
      return {
        key: code,
        label: name,
        where: { code },
        identity: { code },
        data: {
          type,
          province,
          name,
          address,
          phone,
          mapUrl,
          latitude: optionalNumber(raw, "lat", 9.5, 15, "a latitude inside Cambodia"),
          longitude: optionalNumber(raw, "lng", 102, 108, "a longitude inside Cambodia"),
          visible: flag(raw, "visible", true),
        },
      };
    },
    keyOf: (r) => r.code,
    toRow: (r) => ({
      type: r.type,
      province: r.province,
      name: r.name,
      address: r.address,
      phone: r.phone,
      map_url: r.mapUrl,
      lat: r.latitude,
      lng: r.longitude,
      visible: r.visible ? "yes" : "no",
    }),
  },
};

const isSet = (name) => Object.hasOwn(SETS, name);

// ---- reading a file ----
const normKey = (k) => String(k).trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const normalize = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [normKey(k), v]));

function readRows(file) {
  const body = file.buffer.toString("utf8").replace(/^﻿/, "");
  if (/\.json$/i.test(file.originalname || "")) {
    let json;
    try {
      json = JSON.parse(body);
    } catch {
      throw fail("That file is not valid JSON");
    }
    const list = Array.isArray(json) ? json : json?.rows;
    if (!Array.isArray(list)) throw fail("The JSON file must be a list of rows");
    return list.map((raw, i) => ({ row: i + 1, raw: raw && typeof raw === "object" ? normalize(raw) : {} }));
  }
  const [head, ...rest] = parseCsv(body);
  if (!head) return [];
  const names = head.map(normKey);
  return rest.map((cells, i) => ({ row: i + 2, raw: Object.fromEntries(names.map((n, j) => [n, cells[j]])) }));
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Checks every row and says what would happen; saves the changes unless dryRun. */
async function importFile(name, file, { dryRun }) {
  const set = SETS[name];
  const rows = readRows(file);
  if (!rows.length) throw fail("The file has no rows");
  if (rows.length > MAX_ROWS) throw fail(`The file has more than ${MAX_ROWS} rows. Split it into smaller files.`);

  const stored = new Map((await set.model().findMany()).map((r) => [set.keyOf(r), r]));
  const seen = new Map();
  const skipped = [];
  const changes = [];
  const summary = { added: 0, updated: 0, unchanged: 0 };

  for (const { row, raw } of rows) {
    let item;
    try {
      item = set.parse(raw);
    } catch (e) {
      skipped.push({ row, name: String(raw.name || raw.repair || raw.model || raw.id || "").slice(0, 60), reason: e.message });
      continue;
    }
    if (seen.has(item.key)) {
      skipped.push({ row, name: item.label, reason: `same as row ${seen.get(item.key)}` });
      continue;
    }
    seen.set(item.key, row);
    const old = stored.get(item.key);
    if (!old) summary.added++;
    else if (set.fields.every((f) => same(old[f], item.data[f]))) {
      summary.unchanged++;
      continue;
    } else summary.updated++;
    changes.push(item);
  }

  if (!dryRun && changes.length) {
    await prisma.$transaction(
      changes.map((c) => set.model().upsert({ where: c.where, update: c.data, create: { ...c.identity, ...c.data } })),
      { timeout: 120000 },
    );
  }
  return { ...summary, skipped };
}

// ---- export ----
// Excel runs a cell that starts with = + - @ as a formula, so those get a leading quote (numbers are left alone)
const cell = (v) => {
  let s = Array.isArray(v) ? v.join(";") : String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

async function exportFile(name, format) {
  const set = SETS[name];
  const rows = (await set.model().findMany({ orderBy: set.orderBy })).map(set.toRow);
  if (format === "json") return { type: "application/json", ext: "json", body: JSON.stringify(rows, null, 2) };
  const lines = rows.map((r) => set.header.map((h) => cell(r[h])).join(","));
  // the BOM lets Excel read Khmer text
  return { type: "text/csv", ext: "csv", body: `﻿${[set.header.join(","), ...lines].join("\r\n")}\r\n` };
}

const template = (name) => {
  const set = SETS[name];
  return `﻿${set.header.join(",")}\r\n${set.example.map(cell).join(",")}\r\n`;
};

async function summary() {
  return Promise.all(
    Object.entries(SETS).map(async ([set, def]) => {
      const [total, sample, latest] = await Promise.all([
        def.model().count(),
        def.fields.includes("placeholder") ? def.model().count({ where: { placeholder: true } }) : 0,
        def.model().findFirst({ orderBy: { updatedAt: "desc" }, select: { updatedAt: true } }),
      ]);
      return { set, label: def.label, total, sample, updatedAt: latest?.updatedAt ?? null };
    }),
  );
}

async function listRows(name, limit = 500) {
  const set = SETS[name];
  return (await set.model().findMany({ orderBy: set.orderBy, take: Math.min(Math.max(Number(limit) || 500, 1), 500) })).map(set.toRow);
}

module.exports = { isSet, importFile, exportFile, template, summary, listRows };
