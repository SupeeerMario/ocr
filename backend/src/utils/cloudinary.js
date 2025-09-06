const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

async function uploadFile(filePath, folder = process.env.CLOUDINARY_FOLDER || "ocr_results") {
  return await cloudinary.uploader.upload(filePath, {
    folder,
    resource_type: "auto", // auto-detect (pdf, image, docx, json, etc.)
  });
}

module.exports = { cloudinary, uploadFile };
