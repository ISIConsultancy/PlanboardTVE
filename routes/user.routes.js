const express = require("express");
const router = express.Router();
const db = require("../config/database");
const authMiddleware = require("../middleware/auth.middleware");
const roleMiddleware = require("../middleware/role.middleware");

// Admin only
router.get("/", authMiddleware, roleMiddleware("admin"), (req, res) => {
  db.all("SELECT id, username, role FROM users", (err, users) => {
    if (err) return res.status(500).json({ message: "DB error" });
    res.json(users);
  });
});

module.exports = router;
