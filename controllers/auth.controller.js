const bcrypt = require("bcrypt");
const db = require("../config/database");

exports.login = (req, res) => {
  const { username, password } = req.body;

  db.get(
    "SELECT * FROM users WHERE username = ?",
    [username],
    async (err, user) => {
      if (err) return res.status(500).json({ message: "DB error" });
      if (!user) return res.status(401).json({ message: "Invalid login" });

      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) return res.status(401).json({ message: "Invalid login" });

      req.session.user = {
        id: user.id,
        username: user.username,
        role: user.role
      };

      res.json({
        message: "Login successful",
        user: req.session.user
      });
    }
  );
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out" });
  });
};

exports.me = (req, res) => {
  res.json(req.session.user || null);
};
