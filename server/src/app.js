const cors = require("cors");
const express = require("express");
const morgan = require("morgan");

const routes = require("./routes");
const { adminOrigins } = require("./modules/admin/auth");

const app = express();

// One line per request in the host's log (method, path without the query, status, time). Nothing from the body or query is logged.
morgan.token("path", (req) => req.originalUrl.split("?")[0]);
app.use(morgan(":method :path :status :response-time ms"));

// Behind a host's proxy (Render), read the visitor's own address so rate limits are per person, not shared.
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === "production" ? 1 : 0)));

// the public API is open to any page; /api/admin only to our own, with its cookie
const publicCors = cors();
const adminCors = cors({ origin: adminOrigins(), credentials: true });
app.use((req, res, next) => (req.path.startsWith("/api/admin") ? adminCors : publicCors)(req, res, next));
app.use(express.json());

app.use("/api", routes);

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

module.exports = app;
