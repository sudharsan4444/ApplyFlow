import mongoose from "mongoose";
import { connect } from "./connect.js";

await connect();
try {
  const db = mongoose.connection.db;
  await db.command({ ping: 1 });
  await db.collection("applications").findOne({}, { projection: { _id: 1 } });
  console.log("Connected to applyflow. Ping and applications read succeeded.");
} catch {
  console.error(
    "Database check failed. Check network access and database permissions.",
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
