require("dotenv/config");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const load = (name) => require(path.join(__dirname, "../data", name));

async function main() {
  const values = load("cambodia_used_car_values.json");
  for (const v of values) {
    const [yearFrom, yearTo] = v.year.split("-").map(Number);
    const data = {
      marketMinUsd: v.market_min_usd,
      marketMaxUsd: v.market_max_usd,
      placeholder: Boolean(v.placeholder),
    };
    await prisma.usedCarValue.upsert({
      where: { brand_model_yearFrom_yearTo: { brand: v.brand, model: v.model, yearFrom, yearTo } },
      update: data,
      create: { brand: v.brand, model: v.model, yearFrom, yearTo, ...data },
    });
  }

  const repairs = load("cambodia_repair_benchmarks.json");
  for (const r of repairs) {
    const severity = r.severity.toUpperCase();
    const data = {
      car: r.car,
      repair: r.repair,
      fairMinUsd: r.fair_min_usd,
      fairMaxUsd: r.fair_max_usd,
      overchargeAboveUsd: r.overcharge_above_usd,
      models: r.models || [],
      placeholder: Boolean(r.placeholder),
    };
    await prisma.repairBenchmark.upsert({
      where: { slug_severity: { slug: r.id, severity } },
      update: data,
      create: { slug: r.id, severity, ...data },
    });
  }

  const garages = load("ppi_partner_garages.json");
  for (const g of garages) {
    const data = {
      name: g.name,
      khan: g.khan,
      latitude: g.lat,
      longitude: g.lng,
      phone: g.phone,
      evCertified: Boolean(g.ev_certified),
      servesNormal: g.serves_normal !== false,
      placeholder: Boolean(g.placeholder),
    };
    await prisma.partnerGarage.upsert({ where: { code: g.id }, update: data, create: { code: g.id, ...data } });
  }

  console.log(`Imported ${values.length} car values, ${repairs.length} repair benchmarks, ${garages.length} garages`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
