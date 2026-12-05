const { z } = require("zod");

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  fullName: z.string().min(1).max(100).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128)
});

const emailSchema = z.object({
  email: z.string().email()
});

const tokenSchema = z.object({
  token: z.string().min(32).max(256)
});

const resetPasswordSchema = z.object({
  token: z.string().min(32).max(256),
  newPassword: z.string().min(8).max(128)
});

module.exports = {
  registerSchema,
  loginSchema,
  emailSchema,
  tokenSchema,
  resetPasswordSchema
};
