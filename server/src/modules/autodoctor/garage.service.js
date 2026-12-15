const { prisma } = require("../../libs/prisma");

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const rad = (d) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
};

// a garage must be able to work on the car: EV cars need an EV-certified one, regular cars one that serves them.
// Some garages do both. Results are then ordered by distance.
const nearestGarages = async (lat, lng, isEv = false, limit = 3) => {
  const garages = await prisma.partnerGarage.findMany({
    where: isEv ? { evCertified: true } : { servesNormal: true },
  });
  return garages
    .map((g) => {
      const distanceKm = Math.round(haversineKm(lat, lng, g.latitude, g.longitude) * 10) / 10;
      return {
        id: g.code,
        name: g.name,
        khan: g.khan,
        phone: g.phone,
        evCertified: g.evCertified,
        servesNormal: g.servesNormal,
        placeholder: g.placeholder,
        distanceKm,
        driveMins: Math.max(3, Math.round(distanceKm * 3.2)),
        mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${g.latitude},${g.longitude}`,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
};

module.exports = { nearestGarages };
