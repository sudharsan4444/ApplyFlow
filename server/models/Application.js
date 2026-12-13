import mongoose from "mongoose";
import { statuses, types, email, web, limits } from "../../shared.js";
const requiredText = {
  type: String,
  trim: true,
  required: true,
};
const schema = new mongoose.Schema(
  {
    companyName: { ...requiredText, maxlength: limits.companyName },
    role: { ...requiredText, maxlength: limits.role },
    jobType: { type: String, enum: types, required: true, default: types[0] },
    location: { type: String, trim: true, maxlength: limits.location },
    status: {
      type: String,
      enum: statuses,
      required: true,
      default: statuses[0],
    },
    appliedDate: { type: Date, required: true, index: true },
    followUpDate: {
      type: Date,
      index: true,
      validate(value) {
        return !value || value >= this.appliedDate;
      },
    },
    recruiterEmail: {
      type: String,
      match: email,
      maxlength: limits.recruiterEmail,
    },
    applicationUrl: {
      type: String,
      validate: (v) => !v || web(v),
      maxlength: limits.applicationUrl,
    },
    notes: { type: String, maxlength: limits.notes },
  },
  { timestamps: true, optimisticConcurrency: true },
);
export default mongoose.model("Application", schema);
