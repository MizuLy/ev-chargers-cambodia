const express = require("express");
const multer = require("multer");
const { rateLimit } = require("express-rate-limit");
const { carModelsHandler, carValueHandler, diagnoseHandler, repairsHandler, quickCheckHandler } = require("./autodoctor.controller");

const router = express.Router();

// the diagnose endpoint calls a paid AI model: keep uploads small and requests rare
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a minute." },
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)),
}).single("photo");

const uploadPhoto = (req, res, next) =>
  upload(req, res, (err) => {
    if (!err) return next();
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    res.status(400).json({ error: tooBig ? "Photo must be under 5 MB" : "Could not read the photo" });
  });

router.get("/car-models", carModelsHandler);
router.get("/car-value", carValueHandler);
router.get("/repairs", repairsHandler);
router.get("/quick-check", quickCheckHandler);
router.post("/diagnose", limiter, uploadPhoto, diagnoseHandler);

module.exports = router;
