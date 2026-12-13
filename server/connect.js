import "dotenv/config";
import mongoose from "mongoose";
export async function connect() {
  if (
    !process.env.MONGODB_URI ||
    process.env.MONGODB_URI.includes("@CLUSTER_HOST")
  ) {
    console.error(
      "Set MONGODB_URI in server/.env or run npm run dev:local from the repository root.",
    );
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: "applyflow",
      serverSelectionTimeoutMS: 8000,
    });
  } catch {
    console.error(
      "MongoDB connection failed. Check MONGODB_URI and network access.",
    );
    process.exit(1);
  }
}
