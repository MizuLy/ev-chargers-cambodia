const express = require("express");

const evStationRoute = require("./modules/ev-stations/evStation.route");
const testRoute = require("./modules/test/test.route");

const router = express.Router();

router.use("/ev-stations", evStationRoute);
router.use("/autodoctor", require("./modules/autodoctor/autodoctor.route"));
router.use("/test", testRoute);
router.use("/admin", require("./modules/admin/admin.route"));
router.use("/gas-stations", require("./modules/gas-stations/gasStation.route"));

module.exports = router;
