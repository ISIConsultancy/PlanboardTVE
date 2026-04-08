const bcrypt = require("bcrypt");
const db = require("../config/database"); // adjust path if needed

// CHANGE THESE VALUES
const username = "worker1";
const password = "worker123";
const role = "worker";

(async () => {
  try {
    const password_hash = await bcrypt.hash(password, 10);

    db.run(
      "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
      [username, password_hash, role],
      function (err) {
        if (err) {
          console.error("Error adding user:", err.message);
        } else {
          console.log(`✅ User added: ${username} (id: ${this.lastID})`);
        }
        db.close();
      }
    );
  } catch (err) {
    console.error(err);
  }
})();
