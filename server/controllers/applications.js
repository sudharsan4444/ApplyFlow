import Application from "../models/Application.js";
import { date, validate, statuses, types } from "../../shared.js";
const send = (res, data, message = "Applications retrieved", code = 200) =>
  res.status(code).json({ success: true, message, data });
export function fail(status, message) {
  throw Object.assign(new Error(message), { status, public: true });
}
export async function load(req, res, next) {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id))
    fail(400, "Invalid application ID");
  req.record = await Application.findById(req.params.id);
  if (!req.record) fail(404, "Application not found");
  next();
}
export async function list(req, res) {
  send(res, await Application.find().sort({ appliedDate: -1, _id: -1 }));
}
export function get(req, res) {
  send(res, req.record, "Application retrieved");
}
export async function remove(req, res) {
  await req.record.deleteOne();
  send(res, null, "Application deleted");
}
const fields = [
  "companyName",
  "role",
  "jobType",
  "location",
  "appliedDate",
  "status",
  "followUpDate",
  "recruiterEmail",
  "applicationUrl",
  "notes",
];
export async function save(req, res) {
  const record = req.record || new Application();
  if (!req.body || !Object.keys(req.body).length)
    fail(400, "Provide application fields");
  const input = {};
  for (let key of fields) {
    const value = record.get(key);
    input[key] =
      value instanceof Date ? value.toISOString().slice(0, 10) : value;
  }
  for (const [key, value] of Object.entries(req.body)) {
    if (
      !fields.includes(key) ||
      (typeof value !== "string" && !(key === "followUpDate" && value === null))
    )
      fail(400, "Invalid application field");
    input[key] = value?.trim();
  }
  const [error] = Object.values(validate(input));
  if (error) fail(400, error);
  record.set({ ...input, followUpDate: input.followUpDate || null });
  send(
    res,
    await record.save(),
    req.record ? "Application updated" : "Application created",
    req.record ? 200 : 201,
  );
}
export async function stats(req, res) {
  const today = req.query.today ?? new Date().toISOString().slice(0, 10);
  if (typeof today !== "string" || !date(today)) fail(400, "Invalid date");
  const count = (key) => [{ $group: { _id: "$" + key, count: { $sum: 1 } } }];
  const [result] = await Application.aggregate([
    { $sort: { appliedDate: -1, _id: -1 } },
    {
      $facet: {
        byStatus: count("status"),
        byType: count("jobType"),
        recent: [{ $limit: 5 }],
        upcoming: [
          { $match: { followUpDate: { $gte: new Date(today) } } },
          { $sort: { followUpDate: 1 } },
        ],
        overdue: [
          { $match: { followUpDate: { $type: "date", $lt: new Date(today) } } },
          { $sort: { followUpDate: 1 } },
        ],
        activity: count("appliedDate"),
      },
    },
  ]);
  const counts = (keys, rows) =>
    Object.fromEntries(
      keys.map((k) => [k, rows.find((r) => r._id === k)?.count || 0]),
    );
  send(
    res,
    {
      ...result,
      total: result.byStatus.reduce((sum, row) => sum + row.count, 0),
      byStatus: counts(statuses, result.byStatus),
      byType: counts(types, result.byType),
    },
    "Statistics retrieved",
  );
}
