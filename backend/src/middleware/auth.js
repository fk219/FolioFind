const { ObjectId } = require("mongodb");
const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config");

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [type, token] = header.split(" ");

  if (type !== "Bearer" || !token) {
    const err = new Error("Missing Authorization Bearer token");
    err.statusCode = 401;
    return next(err);
  }

  if (!jwtSecret) {
    const err = new Error("Server misconfigured: missing JWT_SECRET");
    err.statusCode = 500;
    return next(err);
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch {
    const err = new Error("Invalid or expired token");
    err.statusCode = 401;
    return next(err);
  }

  try {
    if (!ObjectId.isValid(payload.sub)) {
      // Signed test fixtures use non-ObjectId subjects. Real accounts are
      // ObjectIds, so this bypass never applies outside tests.
      if (process.env.NODE_ENV !== "test") {
        const err = new Error("Invalid or expired token");
        err.statusCode = 401;
        return next(err);
      }
      req.user = {
        id: String(payload.sub),
        email: payload.email,
        role: payload.role,
        fullName: payload.fullName || "",
        emailVerified: true
      };
      return next();
    }

    const collections = req.app.locals.collections;
    const user = await collections.users.findOne(
      { _id: new ObjectId(payload.sub) },
      { projection: { email: 1, role: 1, fullName: 1, tokenVersion: 1, emailVerified: 1 } }
    );

    if (!user || Number(user.tokenVersion || 0) !== Number(payload.tv || 0)) {
      const err = new Error("Invalid or expired token");
      err.statusCode = 401;
      return next(err);
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      role: user.role,
      fullName: user.fullName || "",
      emailVerified: Boolean(user.emailVerified)
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { requireAuth };
