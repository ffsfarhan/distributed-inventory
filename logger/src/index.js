import dotenv from "dotenv";
import app from "../app.js";
import connectDB from "../config/db.js";

dotenv.config();

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log("─────────────────────────────────────────");
    console.log(`🚀 Logger Service running on port ${PORT}`);
    console.log(`📊 MongoDB: ${process.env.MONGO_URI}`);
    console.log(`🌐 Health: http://localhost:${PORT}/health`);
    console.log(`📝 POST log: http://localhost:${PORT}/api/log`);
    console.log(`📋 GET logs: http://localhost:${PORT}/api/logs`);
    console.log("─────────────────────────────────────────");
  });
};

process.on("unhandledRejection", (err) => {
  console.error("💥 Unhandled Rejection:", err.message);
  process.exit(1);
});

startServer();