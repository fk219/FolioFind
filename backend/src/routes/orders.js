const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { orderCreateSchema, orderActionSchema } = require("../validation/orderSchemas");
const ordersController = require("../controllers/ordersController");

module.exports = function ordersRoutes(collections) {
  const router = express.Router();

  router.use(requireAuth);

  router.post("/", async (req, res, next) => {
    try {
      const payload = orderCreateSchema.parse(req.body);
      const result = await ordersController.create(collections, payload, req.user);
      res.status(result.idempotentReplay ? 200 : 201).json({
        message: result.idempotentReplay ? "Order already exists" : "Order created",
        order: result.order,
        idempotentReplay: result.idempotentReplay
      });
    } catch (error) {
      if (error?.name === "ZodError") error.statusCode = 400;
      next(error);
    }
  });

  router.get("/mine", async (req, res, next) => {
    try {
      res.json(await ordersController.listMine(collections, req.user.id));
    } catch (error) {
      next(error);
    }
  });

  router.get("/seller", async (req, res, next) => {
    try {
      res.json(await ordersController.listSeller(collections, req.user.id));
    } catch (error) {
      next(error);
    }
  });

  router.get("/:id", async (req, res, next) => {
    try {
      res.json(await ordersController.getById(collections, req.params.id, req.user));
    } catch (error) {
      next(error);
    }
  });

  const action = (handler) => async (req, res, next) => {
    try {
      orderActionSchema.parse(req.body || {});
      res.json(await handler(collections, req.params.id, req.user));
    } catch (error) {
      if (error?.name === "ZodError") error.statusCode = 400;
      next(error);
    }
  };

  router.post("/:id/pay", action(ordersController.pay));
  router.post("/:id/fulfill", action(ordersController.fulfill));
  router.post("/:id/cancel", action(ordersController.cancel));
  router.post("/:id/refund", action(ordersController.refund));

  return router;
};
