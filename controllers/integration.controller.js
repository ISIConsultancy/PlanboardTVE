const db = require("../config/database");
const socketHelper = require("../sockets/planning.socket");

exports.receiveOrderPlanning = (req, res) => {
  const { orderinfo, planningline } = req.body;

  if (!orderinfo || !planningline) {
    return res.status(400).json({ message: "Invalid payload" });
  }

  const title = `${orderinfo.orderNumber} - ${orderinfo.customerName}`;

  // Insert as unplanned (start_time and end_time = NULL)
  db.run(
    `
    INSERT INTO events (
      title,
      start_time,
      end_time,
      plan_time,
      order_id,
      order_number,
      customer_name,
      device,
      notes,
      color
    )
    VALUES (?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      title,
      planningline.planTime, // store planTime in the DB
      orderinfo.orderID,
      orderinfo.orderNumber,
      orderinfo.customerName,
      planningline.device,
      planningline.notes,
      planningline.b_color
    ],
    function (err) {
      if (err) {
        console.error("DB Error:", err.message);
        return res.status(500).json({ message: "DB error" });
      }

      const newEvent = {
        id: this.lastID,
        title,
        start_time: null,
        end_time: null,
        plan_time: planningline.planTime,
        order_id: orderinfo.orderID,
        order_number: orderinfo.orderNumber,
        customer_name: orderinfo.customerName,
        device: planningline.device,
        notes: planningline.notes,
        color: planningline.b_color
      };

      // Emit to connected clients (e.g., admin calendar)
      socketHelper.emitNewEvent(newEvent);

      res.status(201).json({
        message: "Unplanned order received",
        event_id: this.lastID
      });
    }
  );
};
