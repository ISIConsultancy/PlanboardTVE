const express = require("express");
const router = express.Router();
const controller = require("../controllers/integration.controller");

// No auth — trusted internal system
router.post("/order", controller.receiveOrderPlanning);

module.exports = router;
