const EV_BRANDS = ["byd", "tesla", "aion", "zeekr"];

// true when the car name (or brand) is an electric brand
const isEvName = (name = "") => {
  const lower = String(name).toLowerCase();
  return EV_BRANDS.some((b) => lower.includes(b));
};

module.exports = { isEvName };
