require("dotenv").config();

function getEnv(name, fallback = "") {
  const value = process.env[name];
  return value === undefined ? fallback : value;
}

function getNumber(name, fallback) {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

const nodeEnv = getEnv("NODE_ENV", "development");

module.exports = {
  nodeEnv,
  port: getNumber("PORT", 5000),
  mongoUri: getEnv("MONGO_URI", ""),
  corsOrigin: getEnv("CORS_ORIGIN", "http://localhost:5173"),
  jwtSecret: getEnv("JWT_SECRET", nodeEnv === "test" ? "test_secret" : ""),
  jwtExpiresIn: getEnv("JWT_EXPIRES_IN", "7d"),
  adminEmail: getEnv("ADMIN_EMAIL", ""),
  adminPassword: getEnv("ADMIN_PASSWORD", ""),
  reservationTtlMinutes: getNumber("RESERVATION_TTL_MINUTES", 30),
  mailMode: getEnv("MAIL_MODE", "log"),
  resendApiKey: getEnv("RESEND_API_KEY", ""),
  emailFrom: getEnv("EMAIL_FROM", "no-reply@furqankhan.dev"),
  frontendUrl: getEnv("FRONTEND_URL", "http://localhost:5173").replace(/\/$/, ""),
  verifyTokenTtlMinutes: getNumber("VERIFY_TOKEN_TTL_MINUTES", 60),
  resetTokenTtlMinutes: getNumber("RESET_TOKEN_TTL_MINUTES", 30),
  requireEmailVerification: getEnv("REQUIRE_EMAIL_VERIFICATION", "false") === "true"
};
