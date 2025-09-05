const { createWorker } = require('tesseract.js');
const path = require('path');
const fs = require('fs').promises;
const poppler = require('pdf-poppler');
const logger = require('./logger');

const ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg']);

function allowedFile(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext);
}

async function processPdf(pdfPath, outputDir, jobId) {
  try {
    // Create a directory for PDF page images
    const pdfImagesDir = path.join(outputDir, `pdf_images_${jobId}`);
    await fs.mkdir(pdfImagesDir, { recursive: true });

    // Convert PDF to images
    const opts = {
      format: 'jpeg',
      out_dir: pdfImagesDir,
      out_prefix: 'page',
      page: null // Convert all pages
    };

    await poppler.convert(pdfPath, opts);
    
    // Get all converted pages
    const files = await fs.readdir(pdfImagesDir);
    const pageFiles = files
      .filter(file => file.endsWith('.jpg') || file.endsWith('.jpeg'))
      .sort();
    
    const results = [];
    const worker = await createWorker({
      logger: m => logger.debug(m)
    });

    await worker.loadLanguage('ara+eng');
    await worker.initialize('ara+eng');
    
    // Process each page
    for (let i = 0; i < pageFiles.length; i++) {
      const pagePath = path.join(pdfImagesDir, pageFiles[i]);
      try {
        const { data: { text } } = await worker.recognize(pagePath);
        
        results.push({
          page: i + 1,
          text: text.trim(),
          has_text: text.trim().length > 0
        });
        
        // Clean up the page image
        await fs.unlink(pagePath).catch(console.error);
      } catch (error) {
        logger.error(`Error processing page ${i + 1}:`, error);
        throw error;
      }
    }

    await worker.terminate();
    
    // Remove the temporary directory
    await fs.rmdir(pdfImagesDir).catch(console.error);
    
    return results;
  } catch (error) {
    logger.error('PDF processing error:', error);
    throw error;
  }
}

async function processImage(imagePath) {
  const worker = await createWorker({
    logger: m => logger.debug(m)
  });

  try {
    await worker.loadLanguage('ara+eng');
    await worker.initialize('ara+eng');
    await worker.setParameters({
      tessedit_ocr_engine_mode: '3',
      tessedit_pageseg_mode: '6',
      preserve_interword_spaces: '1'
    });

    const { data: { text } } = await worker.recognize(imagePath);
    return [{
      page: 1,
      text: text.trim(),
      has_text: text.trim().length > 0
    }];
  } finally {
    await worker.terminate();
  }
}

module.exports = {
  allowedFile,
  processPdf,
  processImage
};
