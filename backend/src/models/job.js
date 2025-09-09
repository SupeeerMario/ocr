const mongoose = require("mongoose");

const JobSchema = new mongoose.Schema({
  jobId: { type: String, required: true, unique: true },
  status: { type: String, enum: ["processing", "completed", "failed"], default: "processing" },
  originalFilename: { type: String }, // Add this field
  resultUrl: { type: String },  // JSON result in Cloudinary
  docxUrl: { type: String },    // DOCX in Cloudinary
  error: { type: String },      // Add error field for failed jobs
  createdAt: { type: Date, default: Date.now },
  processedAt: { type: Date },  // Add processed timestamp
});

module.exports = mongoose.model("Job", JobSchema);