const { prisma } = require("../../libs/prisma");

const norm = (s) => s.trim().toLowerCase();
const sameModel = (a, b) => norm(a) === norm(b);
// accepts "RX330" or "Lexus RX330"
const matches = (r, name) => sameModel(r.model, name) || sameModel(`${r.brand} ${r.model}`, name);

// the table is small (a few dozen rows), so match names in JS and keep the query trivial
const allRows = () => prisma.usedCarValue.findMany({ orderBy: { id: "asc" } });

const listModels = async () => {
  const models = [];
  for (const r of await allRows()) {
    let m = models.find((x) => sameModel(x.model, r.model));
    if (!m) {
      m = { brand: r.brand, model: r.model, years: [] };
      models.push(m);
    }
    m.years.push(`${r.yearFrom}-${r.yearTo}`);
  }
  return models;
};

// null when the model is unknown or the year is outside every range for it
const carValue = async (model, year, condition) => {
  const row = (await allRows()).find((r) => matches(r, model) && year >= r.yearFrom && year <= r.yearTo);
  if (!row) return null;
  const mid = Math.round((row.marketMinUsd + row.marketMaxUsd) / 2);
  const marketMinUsd = condition === "clean" ? mid : row.marketMinUsd;
  const marketMaxUsd = row.marketMaxUsd;
  const avg = (marketMinUsd + marketMaxUsd) / 2;
  return {
    carTitle: `${row.brand} ${row.model}`,
    yearRange: `${row.yearFrom}-${row.yearTo}`,
    marketMinUsd,
    marketMaxUsd,
    indicativeInsuranceUsd: Math.max(350, Math.round(avg * 0.0135)),
    placeholder: row.placeholder,
  };
};

const hasModel = async (model) => (await allRows()).some((r) => matches(r, model));

// { brand, model } for a known car name, or null
const findCar = async (model) => {
  const row = (await allRows()).find((r) => matches(r, model));
  return row ? { brand: row.brand, model: row.model } : null;
};

module.exports = { listModels, carValue, hasModel, findCar };
