const path = require("path");
const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { corsOrigin } = require("./config");
const errorHandler = require("./middleware/errorHandler");

function createApp({ collections }) {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          "img-src": ["'self'", "data:"]
        }
      }
    })
  );

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  app.get("/health", async (_req, res) => {
    try {
      await collections.books.estimatedDocumentCount();
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ status: "degraded" });
    }
  });

  // Serve static assets from public folder
  const publicPath = path.resolve(__dirname, "..", "public");
  app.use(express.static(publicPath));

  app.locals.collections = collections;

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    skip: (req) =>
      process.env.NODE_ENV === "test" ||
      (req.method === "GET" && req.path === "/me")
  });
  app.use("/api/auth", authLimiter);

  app.use("/api/auth", require("./routes/auth")(collections));
  app.use("/api/books", require("./routes/books")(collections));
  app.use("/api/shelf", require("./routes/shelf")(collections));
  app.use("/api/orders", require("./routes/orders")(collections));

  // Wildcard client router fallback - routes HTML page requests to index.html
  app.get("*", (req, res, next) => {
    if (req.accepts("html") && !req.path.startsWith("/api/")) {
      res.sendFile(path.join(publicPath, "index.html"), (err) => {
        if (err) {
          // If the compiled index.html does not exist yet, fallback to status JSON
          res.status(200).json({ ok: true, message: "API server online. Frontend compiled public assets not found." });
        }
      });
    } else {
      next();
    }
  });

  app.use(errorHandler);
  return app;
}

module.exports = createApp;
