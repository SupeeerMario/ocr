const mongoose = require("mongoose");

const JobSchema = new mongoose.Schema({
  jobId: { type: String, required: true, unique: true },  // ✅ camelCase
  status: { type: String, enum: ["processing", "completed", "failed"], default: "processing" },
  resultUrl: { type: String },  // JSON result in Cloudinary
  docxUrl: { type: String },    // DOCX in Cloudinary
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Job", JobSchema);
