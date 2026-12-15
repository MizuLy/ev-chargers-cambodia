const express = require("express");
const { nearbyHandler, detailsHandler, cambodiaHandler } = require("./test.controller");

const router = express.Router();

router.get("/nearby", nearbyHandler);
router.get("/cambodia", cambodiaHandler);
router.get("/details/:placeId", detailsHandler);

module.exports = router;
