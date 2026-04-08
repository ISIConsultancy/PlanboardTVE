const express = require("express");
const cors = require("cors");
const session = require("express-session");
const http = require("http");
const path = require("path");
const socketHelper = require("./sockets/planning.socket");

// Initialize database (tables)
require("./config/initDb");

// Routes
const authRoutes = require("./routes/auth.routes");
//const eventsRoutes = require("./routes/events.routes");
//const integrationRoutes = require("./routes/integration.routes");
const userRoutes = require("./routes/user.routes");
const ordersRoutes = require("./routes/orders.routes");
const planninglinesRoutes = require("./routes/planninglines.routes");


const app = express();
const PORT = 5000;

// Create HTTP server for Socket.io
const server = http.createServer(app);
const io = socketHelper.init(server);

/* ---------- MIDDLEWARE ---------- */
app.use(cors({
  origin: true,       // allow any origin in LAN
  credentials: true   // allow cookies
}));

app.use(express.json());

app.use(
  session({
    secret: "super-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,             // true only with HTTPS
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    }
  })
);

/* ---------- FRONTEND ---------- */
// Serve static frontend files
app.use(express.static(path.join(__dirname, "frontend")));

// Redirect root to login page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend/login.html"));
});

/* ---------- ROUTES ---------- */
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

app.use("/api/auth", authRoutes);
//app.use("/api/events", eventsRoutes);
//app.use("/api/integrations", integrationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/planninglines", planninglinesRoutes);

/* ---------- SOCKET.IO ---------- */
io.on("connection", (socket) => {
  console.log("⚡ A client connected:", socket.id);
  // Additional socket events handled inside planning.socket.js
});

/* ---------- START SERVER ---------- */
server.listen(PORT, () => {
  console.log(`🚀 Planning Board server running on http://localhost:${PORT}`);
});
