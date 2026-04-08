const express = require("express");
const router = express.Router();
const ordersController = require("../controllers/orders.controller");

router.post("/", ordersController.upsertOrder);
router.get("/", ordersController.getOrders);

module.exports = router;
