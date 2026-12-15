// The two station kinds share every admin action; only their fields differ.
const { randomUUID } = require("crypto");
const { z } = require("zod");
const { prisma } = require("../../libs/prisma");
const match = require("./import/match");
const ev = require("./import/ev");
const gas = require("./import/gas");

const text = (max = 500) => z.preprocess((v) => String(v ?? "").trim() || null, z.string().max(max).nullable());
const number = z.preprocess(
  (v) => (v === null || v === undefined || v === "" ? null : Number(v)),
  z.number().nonnegative().nullable(),
);
const position = {
  name: z.string().trim().min(1, "Name is required").max(300),
  latitude: z.coerce.number({ error: "Latitude is not a number" }).min(-90).max(90),
  longitude: z.coerce.number({ error: "Longitude is not a number" }).min(-180).max(180),
};

const KINDS = {
  ev: {
    model: "evStation",
    header: ev.EV_CSV_HEADER,
    parse: ev.parseEvStationFile,
    fields: ev.EV_UPDATE_FIELDS,
    schema: z.object({
      ...position,
      connectors: z.array(z.enum(["GBT_DC", "CCS2"])),
      open24h: z.boolean(),
      hoursText: text(),
      operator: text(),
      chargerType: text(20),
      powerKw: number,
      priceKhrPerKwh: number,
    }),
    newRow: (r) => ({ ...r, open24h: r.open24h ?? false, externalId: `import_${randomUUID()}`, source: "import" }),
    csv: (s) => [
      s.name, s.latitude, s.longitude, s.connectors.join(";"), s.open24h ? "yes" : "no", s.hoursText,
      s.googlePlaceId, s.osmId, s.operator, s.chargerType, s.powerKw, s.priceKhrPerKwh,
    ],
  },
  gas: {
    model: "gasStation",
    header: gas.GAS_CSV_HEADER,
    parse: gas.parseGasStationFile,
    fields: gas.GAS_UPDATE_FIELDS,
    reject: gas.rejectGasRow,
    schema: z.object({
      ...position,
      nameKm: text(),
      brand: text(60),
      operator: text(),
      fuelTypes: z.array(z.string().max(40)),
      hoursText: text(),
      phone: text(60),
      address: text(),
      needsReview: z.boolean(),
    }),
    newRow: (r) => ({ ...r, source: r.osmId ? "osm" : "google" }),
    csv: (s) => [
      s.osmId, s.googlePlaceId, s.name, s.nameKm, s.brand, s.operator, s.latitude, s.longitude,
      s.fuelTypes.join(";"), s.hoursText, s.phone, s.address, s.needsReview ? "yes" : "no",
    ],
  },
};

const table = (kind, db = prisma) => db[KINDS[kind].model];

const list = (kind) => table(kind).findMany({ orderBy: [{ name: "asc" }, { id: "asc" }] });

const create = (kind, body) => {
  const { newRow, schema } = KINDS[kind];
  const data = newRow(schema.parse(body));
  return table(kind).create({ data: { ...data, source: "admin" } });
};

const update = (kind, id, body) => table(kind).update({ where: { id }, data: KINDS[kind].schema.parse(body) });

const remove = (kind, id) => table(kind).delete({ where: { id } });

// The import rules use lat/lng (the website's column names); our columns are latitude/longitude.
const toColumns = ({ lat, lng, row: _row, ...rest }) => ({
  ...rest,
  ...(lat !== undefined && { latitude: lat }),
  ...(lng !== undefined && { longitude: lng }),
});

const importFile = async (kind, file, { dryRun, removeMissing }) => {
  const { parse, fields, reject, newRow } = KINDS[kind];
  const { rows, errors } = parse(file.buffer, file.originalname || "");
  if (!rows.length && !errors.length) {
    throw Object.assign(new Error("The file has no stations"), { status: 400 });
  }

  const stored = await table(kind).findMany({ orderBy: { id: "asc" } });
  const plan = match.planStationImport(
    rows,
    stored.map((s) => ({ ...s, lat: s.latitude, lng: s.longitude })),
    [...fields],
    reject,
  );
  const staleIds = removeMissing && rows.length ? stored.filter((s) => !plan.matchedIds.has(s.id)).map((s) => s.id) : [];

  if (!dryRun) {
    await prisma.$transaction(
      async (tx) => {
        for (const u of plan.updates) await table(kind, tx).update({ where: { id: u.id }, data: u.patch });
        if (plan.inserts.length) {
          await table(kind, tx).createMany({ data: plan.inserts.map((r) => newRow(toColumns(r))) });
        }
        if (staleIds.length) await table(kind, tx).deleteMany({ where: { id: { in: staleIds } } });
      },
      { timeout: 120000 },
    );
  }
  return match.importSummary(plan, errors, staleIds.length, dryRun);
};

// Excel runs a cell that starts with = + - @ as a formula, so those get a leading quote (numbers are left alone)
const cell = (v) => {
  let s = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** All stations as CSV with the import header, so the file doubles as a backup and re-imports cleanly. */
const exportCsv = async (kind) => {
  const { header, csv } = KINDS[kind];
  const lines = (await list(kind)).map((s) => csv(s).map(cell).join(","));
  return `\ufeff${[header, ...lines].join("\r\n")}\r\n`; // BOM so Excel reads Khmer names
};

const countBy = (items, key) =>
  items.reduce((acc, item) => {
    for (const k of [key(item)].flat()) acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});

const stats = async () => {
  const [evs, gases] = await Promise.all([list("ev"), list("gas")]);
  const latest = (items) => items.reduce((max, s) => (s.updatedAt > max ? s.updatedAt : max), new Date(0));
  return {
    ev: {
      total: evs.length,
      open24h: evs.filter((s) => s.open24h).length,
      byPlug: countBy(evs, (s) => (s.connectors.length ? s.connectors : "Unknown")),
      updatedAt: evs.length ? latest(evs) : null,
    },
    gas: {
      total: gases.length,
      needsReview: gases.filter((s) => s.needsReview).length,
      byBrand: countBy(gases, (s) => s.brand || "Other"),
      updatedAt: gases.length ? latest(gases) : null,
    },
  };
};

module.exports = { KINDS, list, create, update, remove, importFile, exportCsv, stats };
