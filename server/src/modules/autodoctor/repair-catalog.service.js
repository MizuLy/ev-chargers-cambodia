const { prisma } = require("../../libs/prisma");
const { findCar } = require("./autodoctor.service");
const { levelsFor, priceFromLevels } = require("./repair.service");
const { nearestGarages } = require("./garage.service");

const { isEvName } = require("./ev");
const fits = (row, model) => row.models.length === 0 || row.models.some((m) => m.toLowerCase() === model.toLowerCase());

// the repairs a car can pick from: ones made for that model, then ones that fit any car.
// null when the car is unknown.
const listRepairs = async (modelName) => {
  const car = await findCar(modelName);
  if (!car) return null;
  const rows = await prisma.repairBenchmark.findMany({ orderBy: { id: "asc" } });
  const bySlug = new Map();
  for (const r of rows) if (fits(r, car.model) && !bySlug.has(r.slug)) bySlug.set(r.slug, r);
  return [...bySlug.values()]
    .sort((a, b) => Number(a.models.length === 0) - Number(b.models.length === 0))
    .map((r) => ({ slug: r.slug, repair: r.repair, specific: r.models.length > 0 }));
};

// a tap-through check: no AI, the price comes from the table only. Same shape as diagnose.
// returns null when the car or the repair is unknown, or the repair does not fit the car.
const quickCheck = async (modelName, slug, where) => {
  const car = await findCar(modelName);
  if (!car) return null;
  const rows = await prisma.repairBenchmark.findMany({ where: { slug } });
  if (!rows.length || !fits(rows[0], car.model)) return null;
  const isEv = isEvName(car.brand);
  return {
    diagnosis: {
      detectedCar: `${car.brand} ${car.model}`,
      issue: rows[0].repair,
      answer: "",
      tip: "",
      isEv,
    },
    // no level chosen yet: the page shows the full span and asks how bad it is
    price: priceFromLevels(levelsFor(rows, slug), null),
    garages: await nearestGarages(where.lat, where.lng, isEv),
  };
};

module.exports = { listRepairs, quickCheck };
