import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import app from "../app.js";
test("Application lifecycle", async (t) => {
  const db = await MongoMemoryServer.create();
  t.after(async () => {
    await mongoose.disconnect();
    await db.stop();
  });
  await request(app).get("/api/health").expect(503, { ready: false });
  await mongoose.connect(db.getUri("isolated"));
  const api = request(app),
    path = "/api/applications",
    base = {
      companyName: " Orbit ",
      role: "Analyst",
      appliedDate: "2026-02-01",
      followUpDate: "2026-02-02",
    };
  await api.get("/api/health").expect(200, { ready: true });
  const create = async (data) =>
    (await api.post(path).send(data).expect(201)).body.data._id;
  const id = await create(base),
    url = path + "/" + id;
  const other = await create({ ...base, followUpDate: "2026-02-05" });
  assert.equal((await api.get(path).expect(200)).body.data.length, 2);
  assert.equal((await api.get(url).expect(200)).body.data.companyName, "Orbit");
  for (const patch of [
    { companyName: " " },
    { role: null },
    { jobType: "x" },
    { status: "x" },
    { recruiterEmail: "x" },
    { applicationUrl: "ftp://x" },
    { appliedDate: "2026-02-30" },
    { followUpDate: "2025-01-01" },
    { $set: {} },
  ])
    await api
      .post(path)
      .send({ ...base, ...patch })
      .expect(400);
  await api.put(url).send({ appliedDate: "2026-02-03" }).expect(400);
  await api.put(url).send({ role: "Developer" }).expect(200);
  assert.equal(
    (await api.put(url).send({ status: "Interview" }).expect(200)).body.data
      .role,
    "Developer",
  );
  const stats = (await api.get(path + "/stats?today=2026-02-04").expect(200))
    .body.data;
  assert.deepEqual(
    [
      stats.total,
      stats.byStatus.Interview,
      stats.byType.Internship,
      stats.upcoming[0]._id,
      stats.overdue[0]._id,
    ],
    [2, 1, 2, other, id],
  );
  await api
    .get(path + "/stats?today=2026-02-30")
    .expect(400, { success: false, message: "Invalid date" });
  await api.get(path + "/stats?today=a&today=b").expect(400);
  await api
    .put(url)
    .send({ notes: "a".repeat(5001) })
    .expect(400, { success: false, message: "Use at most 5000 characters." });
  await api
    .put(url)
    .send({ notes: "a".repeat(5000) })
    .expect(200);
  await api
    .post(path)
    .send({ ...base, notes: "a".repeat(42000) })
    .expect(413);
  await api.post(path).type("json").send("{").expect(400);
  assert.equal((await api.get(path).expect(200)).body.data.length, 2);
  await api.get(path + "/bad").expect(400);
  await api.delete(url).expect(200);
  await api.get(url).expect(404);
  await api.delete(url).expect(404);
  await api.put(url).send({ role: "Tester" }).expect(404);
  await api.get(path + "/" + other).expect(200);
});
