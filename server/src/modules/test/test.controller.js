const { searchNearby, getDetails, coverCambodia } = require("./test.service");

async function nearbyHandler(req, res) {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const radius = Number(req.query.radius || 5000);
  const type = req.query.type || "gas_station";
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(radius)) {
    return res.status(400).json({ error: "lat, lng and radius must be numbers" });
  }
  const { status, data } = await searchNearby({ lat, lng, radius, type });
  console.log(`[places] nearby ${type}: ${data.places ? data.places.length : 0} results`);
  res.status(status).json(data);
}

async function detailsHandler(req, res) {
  const { status, data } = await getDetails(req.params.placeId);
  res.status(status).json(data);
}

async function cambodiaHandler(req, res) {
  const type = req.query.type || "gas_station";
  const data = await coverCambodia(type, { refresh: req.query.refresh === "1" });
  if (data.fromCache) {
    console.log(`[places] cambodia ${type}: ${data.places.length} places from cache (scanned ${data.scannedAt})`);
  } else {
    console.log(
      `[places] cambodia ${type}: ${data.places.length} places from ${data.calls} calls ` +
        `(${data.failedCalls} failed, ${data.saturated.length} hit the 20-result cap${data.quotaExceeded ? ", daily quota ran out" : ""})`,
    );
    for (const msg of new Set(data.errors.map((e) => e.message))) console.log(`[places]   error: ${msg}`);
  }
  res.json(data);
}

module.exports = { nearbyHandler, detailsHandler, cambodiaHandler };
