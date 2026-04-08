let io;

exports.init = (serverInstance) => {
  const { Server } = require("socket.io");
  io = new Server(serverInstance, {
    cors: {
      origin: true,
      credentials: true
    }
  });

  io.on("connection", (socket) => {
    console.log("⚡ Client connected:", socket.id);

    socket.on("disconnect", () => {
      console.log("⚡ Client disconnected:", socket.id);
    });
  });

  return io;
};

exports.emitNewEvent = (event) => {
  if (io) {
    io.emit("newEvent", event);
  }
};
