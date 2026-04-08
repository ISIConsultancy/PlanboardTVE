const db = require("../config/database");

/* -------------------- GET EVENTS -------------------- */
exports.getEvents = (req, res) => {
  const user = req.session.user;

  let query = `
    SELECT
      events.id,
      events.title,
      events.start_time,
      events.end_time,
      events.plan_time,
      events.order_id,
      events.order_number,
      events.customer_name,
      events.device,
      events.notes,
      events.color,
      events.assigned_user_id,
      users.username AS assigned_user
    FROM events
    LEFT JOIN users ON users.id = events.assigned_user_id
  `;
  const params = [];

  if (user.role === "worker") {
    query += " WHERE events.assigned_user_id = ?";
    params.push(user.id);
  }

  db.all(query, params, (err, events) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "DB error" });
    }
    res.json(events);
  });
};

/* -------------------- CREATE EVENT -------------------- */
exports.createEvent = (req, res) => {
  const {
    title,
    start_time,
    end_time,
    planTime,
    assigned_user_id,
    device,
    notes,
    color,
    order_id,
    order_number,
    customer_name
  } = req.body;

  db.run(
    `
    INSERT INTO events (
      title,
      start_time,
      end_time,
      plan_time,
      assigned_user_id,
      device,
      notes,
      color,
      order_id,
      order_number,
      customer_name,
      created_by
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      title,
      start_time || null,
      end_time || null,
      planTime || "00:20:00",
      assigned_user_id || null,
      device || null,
      notes || null,
      color || null,
      order_id || null,
      order_number || null,
      customer_name || null,
      req.session.user.id
    ],
    function (err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "DB error" });
      }

      res.status(201).json({
        id: this.lastID,
        title,
        start_time,
        end_time,
        plan_time: planTime,
        assigned_user_id,
        device,
        notes,
        color,
        order_id,
        order_number,
        customer_name
      });
    }
  );
};

/* -------------------- UPDATE EVENT -------------------- */
exports.updateEvent = (req, res) => {
  const { id } = req.params;
  const {
    title,
    start_time,
    end_time,
    planTime,
    assigned_user_id,
    device,
    notes,
    color
  } = req.body;

  db.run(
    `
    UPDATE events
    SET
      title = COALESCE(?, title),
      start_time = COALESCE(?, start_time),
      end_time = COALESCE(?, end_time),
      plan_time = COALESCE(?, plan_time),
      assigned_user_id = COALESCE(?, assigned_user_id),
      device = COALESCE(?, device),
      notes = COALESCE(?, notes),
      color = COALESCE(?, color)
    WHERE id = ?
    `,
    [
      title,
      start_time,
      end_time,
      planTime,
      assigned_user_id,
      device,
      notes,
      color,
      id
    ],
    function (err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "DB error" });
      }
      res.json({ message: "Event updated" });
    }
  );
};

/* -------------------- DELETE EVENT -------------------- */
exports.deleteEvent = (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM events WHERE id = ?", [id], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "DB error" });
    }
    res.json({ message: "Event deleted" });
  });
};