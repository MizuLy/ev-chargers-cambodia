const express = require("express");
const { prisma } = require("../../libs/prisma");

const router = express.Router();

// the public map; stations flagged for review stay hidden until an admin clears the flag
router.get("/", async (req, res) => {
  res.json(await prisma.gasStation.findMany({ where: { needsReview: false }, orderBy: { id: "asc" } }));
});

module.exports = router;
