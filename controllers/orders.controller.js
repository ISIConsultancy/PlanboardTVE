const db = require("../config/database");

// Create or update order info
exports.upsertOrder = (req, res) => {
  const { orderID, orderNumber, customerName, customerNumber, orderDate, orderDescription } = req.body;

  db.run(
    `
    INSERT INTO orders (order_id, order_number, customer_name, customer_number, order_date, order_description)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(order_id) DO UPDATE SET
      order_number=excluded.order_number,
      customer_name=excluded.customer_name,
      customer_number=excluded.customer_number,
      order_date=excluded.order_date,
      order_description=excluded.order_description
    `,
    [orderID, orderNumber, customerName, customerNumber, orderDate, orderDescription],
    function(err) {
      if (err) return res.status(500).json({ message: "DB error", error: err });
      res.json({ message: "Order saved", orderID });
    }
  );
};

// Get all orders (optional)
exports.getOrders = (req, res) => {
  db.all("SELECT * FROM orders", [], (err, rows) => {
    if (err) return res.status(500).json({ message: "DB error", error: err });
    res.json(rows);
  });
};
