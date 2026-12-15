import { plugLabel } from "../../utils/stations";

// what differs between the EV and gas admin pages
export const KINDS = {
  ev: {
    title: "EV stations",
    fields: [
      { key: "name", label: "Name" },
      { key: "latitude", label: "Latitude", type: "number" },
      { key: "longitude", label: "Longitude", type: "number" },
      { key: "connectors", label: "Plugs", type: "checks", options: [["GBT_DC", "GB/T"], ["CCS2", "CCS2"]] },
      { key: "open24h", label: "Open 24 hours", type: "check" },
      { key: "hoursText", label: "Hours" },
      { key: "operator", label: "Operator" },
      { key: "chargerType", label: "Charger type" },
      { key: "powerKw", label: "Power (kW)", type: "number" },
      { key: "priceKhrPerKwh", label: "Price (riel per kWh)", type: "number" },
    ],
    empty: { name: "", latitude: "", longitude: "", connectors: [], open24h: false },
    detail: (s) => [plugLabel(s.connectors), s.open24h ? "Open 24 hours" : s.hoursText || "Hours unknown"].join(" · "),
    template:
      "name,lat,lng,plugs,open24h,hours\r\nSample Charging Station,11.5564,104.9282,GBT_DC;CCS2,yes,\r\nAnother Station,13.3633,103.8564,CCS2,no,8:00 - 20:00\r\n",
  },
  gas: {
    title: "Gas stations",
    fields: [
      { key: "name", label: "Name" },
      { key: "nameKm", label: "Name in Khmer" },
      { key: "brand", label: "Brand" },
      { key: "latitude", label: "Latitude", type: "number" },
      { key: "longitude", label: "Longitude", type: "number" },
      { key: "fuelTypes", label: "Fuel types (separate with ;)", type: "list" },
      { key: "hoursText", label: "Hours" },
      { key: "phone", label: "Phone" },
      { key: "address", label: "Address" },
      { key: "operator", label: "Operator" },
      { key: "needsReview", label: "Needs review (hidden from the public map)", type: "check" },
    ],
    empty: { name: "", latitude: "", longitude: "", fuelTypes: [], needsReview: false },
    detail: (s) =>
      [s.brand || "Brand not listed", s.hoursText || "Hours unknown", s.needsReview && "Needs review"].filter(Boolean).join(" · "),
    template:
      "osm_id,google_place_id,name,name_km,brand,operator,lat,lng,fuel_types,hours,phone,address,needs_review\r\nnode/1,,Sample Gas Station,,PTT,,11.5564,104.9282,Diesel;Octane 95,24/7,,,no\r\n",
  },
};
