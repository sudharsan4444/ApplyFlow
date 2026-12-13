import express from "express";
import mongoose from "mongoose";
import helmet from "helmet";
import cors from "cors";
import routes from "./routes/applications.js";
const app = express();
app.use(
  helmet(),
  cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }),
  express.json({ limit: "40kb" }),
);
app.get("/api/health", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) throw new Error();
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2500 });
    res.json({ ready: true });
  } catch {
    res.status(503).json({ ready: false });
  }
});
app.use("/api/applications", routes);
app.use((req, res) =>
  res.status(404).json({ success: false, message: "Route not found" }),
);
app.use((err, req, res, next) => {
  let status = err.public
    ? err.status
    : err.name === "VersionError"
      ? 409
      : err.name === "ValidationError" || err.status === 400
        ? 400
        : err.status === 413
          ? 413
          : 500;
  res.status(status).json({
    success: false,
    message: err.public
      ? err.message
      : {
          400: "Invalid application data",
          409: "Record changed. Refresh and retry.",
          413: "Request too large",
        }[status] || "Database request failed",
  });
});
export default app;
