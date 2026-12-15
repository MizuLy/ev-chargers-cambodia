const jwt = require("jsonwebtoken");

const COOKIE = "ppi_admin";
const HOURS = 8;

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error("Set JWT_SECRET in server/.env");
  return process.env.JWT_SECRET;
};

// where the admin pages are served from; only these may call /api/admin with the cookie
const adminOrigins = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173").split(",").map((o) => o.trim().replace(/\/$/, ""));

const cookieOptions = () => ({
  httpOnly: true, // page scripts cannot read it
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/api/admin",
});

const signIn = (res, user) => {
  const token = jwt.sign({ sub: String(user.id), email: user.email }, secret(), { expiresIn: `${HOURS}h` });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: HOURS * 3600 * 1000 });
};

const signOut = (res) => res.clearCookie(COOKIE, cookieOptions());

// another website must not be able to send changes using the admin's cookie
const sameSiteOnly = (req, res, next) => {
  const origin = req.get("origin");
  if (req.method !== "GET" && origin && !adminOrigins().includes(origin)) {
    return res.status(403).json({ error: "Not allowed from this site" });
  }
  next();
};

const requireAdmin = (req, res, next) => {
  try {
    const claims = jwt.verify(req.cookies?.[COOKIE] || "", secret(), { algorithms: ["HS256"] });
    req.admin = { id: Number(claims.sub), email: claims.email };
    next();
  } catch {
    res.status(401).json({ error: "Please sign in" });
  }
};

module.exports = { adminOrigins, signIn, signOut, sameSiteOnly, requireAdmin };
