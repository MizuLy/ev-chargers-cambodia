export const DATASETS = {
  "car-values": {
    title: "Used-car values",
    about: "The price range shown on the Used-car value tab, one row per brand, model and year range.",
    columns: "brand, model, year (2010-2012), market_min_usd, market_max_usd",
  },
  repairs: {
    title: "Repair prices",
    about: "The fair price for each repair, with one row per repair and level (minor, moderate, major).",
    columns: "id, car, repair, severity, fair_min_usd, fair_max_usd, overcharge_above_usd, models (separate with ;)",
  },
  garages: {
    title: "Partner garages",
    about: "The garages shown after a repair check, nearest first.",
    columns: "id, name, khan, lat, lng, phone, ev_certified, serves_normal",
  },
};
