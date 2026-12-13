import { connect } from "./connect.js";
import mongoose from "mongoose";
import Application from "./models/Application.js";
import { types, statuses } from "../shared.js";
const samples = [
  ["Orbitly", "Frontend Developer", 0, 1, 0, 2],
  ["Mintwave", "Product Designer", 1, 1, 3, 0],
  ["Pixelpath", "UI Engineer", 1, 0, 2, -1],
  ["Bloomgrid", "Data Analyst", 2, 0, 1, 4],
  ["Summit Labs", "Software Engineer", 4, 1, 4],
  ["Cobalt Works", "UX Researcher", 4, 2, 5],
  ["Fieldnest", "Backend Developer", 4, 0, 0, 6],
  ["Lumenbox", "Design Engineer", 6, 1, 3, 1],
];
const day = (n) => {
  const now = new Date();
  now.setDate(now.getDate() + n);
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};
await connect();
try {
  for (const [
    i,
    [companyName, role, days, type, status, due],
  ] of samples.entries()) {
    const _id = new mongoose.Types.ObjectId("af10de00000000000000000" + i);
    if (process.argv.includes("--clear")) await Application.deleteOne({ _id });
    else if (!(await Application.exists({ _id })))
      await Application.create({
        _id,
        companyName,
        role,
        appliedDate: day(-days),
        status: statuses[status],
        jobType: types[type],
        location: "Remote",
        followUpDate: due === undefined ? null : day(due),
        notes: "ApplyFlow demo record",
      });
  }
} finally {
  await mongoose.disconnect();
}
