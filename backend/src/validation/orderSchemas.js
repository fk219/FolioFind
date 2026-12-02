const { z } = require("zod");

const shippingSchema = z.object({
  shippingName: z.string().trim().min(1).max(120),
  shippingAddress: z.string().trim().min(3).max(300),
  shippingCity: z.string().trim().min(1).max(120),
  shippingPostalCode: z.string().trim().min(2).max(20),
  shippingCountry: z.string().trim().min(2).max(80),
  shippingPhone: z.string().trim().max(30).optional().default("")
});

const orderCreateSchema = shippingSchema.extend({
  bookId: z.string().min(1),
  idempotencyKey: z.string().trim().min(8).max(128),
  note: z.string().trim().max(500).optional().default("")
});

const orderActionSchema = z.object({
  note: z.string().trim().max(500).optional().default("")
});

module.exports = { orderCreateSchema, orderActionSchema };
