const express = require("express");
const {
  registerSchema,
  loginSchema,
  emailSchema,
  tokenSchema,
  resetPasswordSchema
} = require("../validation/authSchemas");
const { requireAuth } = require("../middleware/auth");
const authController = require("../controllers/authController");

module.exports = function authRoutes(collections) {
  const router = express.Router();

  const wrap = (handler) => async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (e) {
      if (e?.name === "ZodError") e.statusCode = 400;
      next(e);
    }
  };

  router.post(
    "/register",
    wrap(async (req, res) => {
      const payload = registerSchema.parse(req.body);
      const result = await authController.register(collections, payload);
      res.status(201).json(result);
    })
  );

  router.post(
    "/login",
    wrap(async (req, res) => {
      const payload = loginSchema.parse(req.body);
      const result = await authController.login(collections, payload);
      res.json(result);
    })
  );

  router.get(
    "/verify-email",
    wrap(async (req, res) => {
      const { token } = tokenSchema.parse(req.query);
      const result = await authController.verifyEmail(collections, token);
      res.json(result);
    })
  );

  router.post(
    "/resend-verification",
    wrap(async (req, res) => {
      const { email } = emailSchema.parse(req.body);
      const result = await authController.resendVerification(collections, email);
      res.status(202).json({
        success: true,
        message: "If that account needs verification, a new link is on its way.",
        ...result
      });
    })
  );

  router.post(
    "/forgot-password",
    wrap(async (req, res) => {
      const { email } = emailSchema.parse(req.body);
      const result = await authController.forgotPassword(collections, email);
      res.status(202).json({
        success: true,
        message: "If that email belongs to an account, a reset link is on its way.",
        ...result
      });
    })
  );

  router.post(
    "/reset-password",
    wrap(async (req, res) => {
      const { token, newPassword } = resetPasswordSchema.parse(req.body);
      const result = await authController.resetPassword(collections, token, newPassword);
      res.json(result);
    })
  );

  router.get("/me", requireAuth, async (req, res) => {
    res.json({ user: req.user });
  });

  return router;
};
