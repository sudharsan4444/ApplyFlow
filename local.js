import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { once } from "node:events";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { createServer } from "vite";

const atlas = process.argv.includes("--atlas");
const port = atlas ? 5219 : 5218;
let db, api, web;
try {
  if (atlas) {
    const { connect } = await import("./server/connect.js");
    await connect();
  } else {
    const dbPath = resolve(
      process.env.APPLYFLOW_DATA_DIR ||
        resolve(homedir(), ".applyflow", "data"),
    );
    await mkdir(dbPath, { recursive: true, mode: 0o700 });
    db = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: "wiredTiger", ip: "127.0.0.1" },
    });
    await mongoose.connect(db.getUri("applyflow"));
  }
  process.env.CLIENT_ORIGIN = "http://127.0.0.1:" + port;
  api = (await import("./server/app.js")).default.listen(0, "127.0.0.1");
  await once(api, "listening");
  process.env.VITE_API_URL = "http://127.0.0.1:" + api.address().port + "/api";
  web = await createServer({
    root: "client",
    clearScreen: false,
    server: {
      host: "127.0.0.1",
      port,
      strictPort: true,
    },
  });
  await web.listen();
  web.printUrls();
  await new Promise((resolve) => {
    process.once("SIGINT", resolve);
    process.once("SIGTERM", resolve);
  });
} finally {
  await web?.close();
  api?.close();
  await mongoose.disconnect();
  await db?.stop({ doCleanup: false });
}
