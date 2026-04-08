const express = require("express");
const router = express.Router();

const eventsController = require("../controllers/events.controller");
const authMiddleware = require("../middleware/auth.middleware");
const roleMiddleware = require("../middleware/role.middleware");

// Everyone logged in can view events
router.get("/", authMiddleware, eventsController.getEvents);

// Admin-only routes
router.post("/", authMiddleware, roleMiddleware("admin"), eventsController.createEvent);
router.put("/:id", authMiddleware, roleMiddleware("admin"), eventsController.updateEvent);
router.delete("/:id", authMiddleware, roleMiddleware("admin"), eventsController.deleteEvent);

module.exports = router;
