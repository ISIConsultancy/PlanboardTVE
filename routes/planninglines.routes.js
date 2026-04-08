const express = require("express");
const router = express.Router();
const controller = require("../controllers/planninglines.controller");

router.get("/", controller.getPlanningLines);
router.post("/", controller.upsertPlanningLine);
router.put("/:id", controller.updateTimes);
router.delete("/:id", controller.deletePlanningLine);
router.put("/:id/fields", controller.updateFields);

module.exports = router;
