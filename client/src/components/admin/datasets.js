export const DATASETS = {
  "car-values": {
    title: "Used-car values",
    about: "The price range shown on the Used-car value tab, one row per brand, model and year range.",
    columns: "brand, model, year (2010-2012), market_min_usd, market_max_usd",
    headers: ["brand", "model", "year", "market_min_usd", "market_max_usd", "placeholder"],
  },
  repairs: {
    title: "Repair prices",
    about: "The fair price for each repair, with one row per repair and level (minor, moderate, major).",
    columns: "id, car, repair, severity, fair_min_usd, fair_max_usd, overcharge_above_usd, models (separate with ;)",
    headers: ["id", "car", "repair", "severity", "fair_min_usd", "fair_max_usd", "overcharge_above_usd", "models", "placeholder"],
  },
  garages: {
    title: "Partner garages",
    about: "The garages shown after a repair check, nearest first. Lat and lng may be blank; those rows are stored but cannot be distance-sorted.",
    columns: "type, province, name, address, phone, map_url, lat, lng, visible",
    headers: ["type", "province", "name", "address", "phone", "map_url", "lat", "lng", "visible"],
  },
};
