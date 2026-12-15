const express = require("express");

const evStationRoute = require("./modules/ev-stations/evStation.route");
const testRoute = require("./modules/test/test.route");

const router = express.Router();

router.use("/ev-stations", evStationRoute);
router.use("/test", testRoute);

module.exports = router;
