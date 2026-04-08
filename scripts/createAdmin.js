const bcrypt = require("bcrypt");
const db = require("../config/database");

(async () => {
  const password = await bcrypt.hash("admin123", 10);

  db.run(
    "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
    ["admin", password, "admin"],
    (err) => {
      if (err) console.error(err);
      else console.log("✅ Admin user created");
    }
  );
})();
