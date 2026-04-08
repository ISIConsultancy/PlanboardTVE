const db = require("../config/database");

// Create or update a planning line
exports.upsertPlanningLine = (req, res) => {
  const {
    orderID,
    planningID,
    planDate,
    planTime,
    actualTime,
    device,
    employee,
    notes,
    b_color,
    start_time,
    end_time
  } = req.body;

  db.run(
    `
    INSERT INTO planninglines (
      order_id, planning_id, plan_date, plan_time, actual_time, device, employee_id, notes, b_color, start_time, end_time
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(planning_id) DO UPDATE SET
      plan_date = excluded.plan_date,
      plan_time = excluded.plan_time,
      actual_time = excluded.actual_time,
      device = excluded.device,
      employee_id = excluded.employee_id,
      notes = excluded.notes,
      b_color = excluded.b_color,
      start_time = excluded.start_time,
      end_time = excluded.end_time
    `,
    [
      orderID,
      planningID,
      planDate || null,
      planTime || null,
      actualTime || null,
      device || null,
      employee || null,
      notes || null,
      b_color || null,
      start_time || null,
      end_time || null
    ],
    function (err) {
      if (err) {
        console.error("DB error:", err.message);
        return res.status(500).json({ message: "DB error", error: err.message });
      }
      res.json({ message: "Planning line saved", planningID });
    }
  );
};

// Get planning lines (optionally join order info)
exports.getPlanningLines = (req, res) => {
  const sql = `
    SELECT pl.*, 
           o.order_number, 
           o.customer_name, 
           o.customer_number, 
           o.order_date, 
           o.order_description
    FROM planninglines pl
    JOIN orders o ON pl.order_id = o.order_id
  `;
  db.all(sql, [], (err, rows) => {
    if (err) {
      console.error("DB error:", err.message);
      return res.status(500).json({ message: "DB error", error: err.message });
    }
    res.json(rows);
  });
};

// Update start/end time when placed or moved on the calendar
exports.updateTimes = (req, res) => {
  const { id } = req.params; // planning_id
  const { start_time, end_time } = req.body;

  db.run(
    `UPDATE planninglines SET start_time = ?, end_time = ? WHERE planning_id = ?`,
    [start_time || null, end_time || null, id],
    function (err) {
      if (err) {
        console.error("DB error:", err.message);
        return res.status(500).json({ message: "DB error", error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: "Planning line not found" });
      }
      res.json({ message: "Times updated", planning_id: id });
    }
  );
};


exports.deletePlanningLine = (req, res) => {
  const { id } = req.params; // planning_id
  db.run(
    `DELETE FROM planninglines WHERE planning_id = ?`,
    [id],
    function (err) {
      if (err) {
        console.error("DB error:", err.message);
        return res.status(500).json({ message: "DB error", error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: "Planning line not found" });
      }
      res.json({ message: "Planning line deleted" });
    }
  );
};

exports.updateFields = (req, res) => {
  const { id } = req.params;
  const { device, notes, b_color, employee } = req.body;

  db.run(
    `
    UPDATE planninglines
    SET device = ?, notes = ?, b_color = ?, employee_id = ?
    WHERE planning_id = ?
    `,
    [device || null, notes || null, b_color || null, employee || null, id],
    function (err) {
      if (err) {
        console.error("DB error:", err.message);
        return res.status(500).json({ message: "DB error", error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: "Planning line not found" });
      }
      res.json({ message: "Fields updated", planning_id: id });
    }
  );
};


