require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const util = require('util');
const readFile = util.promisify(fs.readFile);
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');
const logger = require('./utils/logger');
const { allowedFile, processPdf, processImage } = require('./utils/ocrProcessor');
const officegen = require('officegen');
const Job = require('./models/job');
const { uploadFile } = require('./utils/cloudinary');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 8000;
const UPLOAD_FOLDER = path.resolve(process.env.UPLOAD_DIR || 'uploads');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_FOLDER);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (allowedFile(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, PNG, JPG, and JPEG files are allowed.'));
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// Ensure upload and logs directories exist
const ensureDirs = async () => {
  try {
    await fs.promises.mkdir(UPLOAD_FOLDER, { recursive: true });
    await fs.promises.mkdir(path.join(__dirname, 'logs'), { recursive: true });
    logger.info(`Upload directory: ${UPLOAD_FOLDER}`);
  } catch (err) {
    if (err.code !== 'EEXIST') {
      logger.error('Error creating directories:', err);
      throw err;
    }
  }
};

// Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : 'http://localhost:3001',
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Handle preflight requests
app.options('*', cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Arabic OCR API is running' });
});

// File upload endpoint


// File upload endpoint
// File upload endpoint
// File upload endpoint
// Upload endpoint
// Upload endpoint
// File upload endpoint
// File upload endpoint with improved Cloudinary storage
app.post('/api/v1/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        status: 'error',
        error: 'No file uploaded or invalid file type' 
      });
    }

    const jobId = uuidv4();
    const ext = path.extname(req.file.originalname).toLowerCase();

    logger.info(`📥 Incoming upload request...`);
    logger.info(`✅ File received: ${JSON.stringify(req.file, null, 2)}`);
    logger.info(`🆔 Generated jobId: ${jobId}, file extension: ${ext}`);
    logger.info("📝 Creating DB entry...");

    // ✅ Create DB entry
    const job = await Job.create({
      jobId,
      status: "processing"
    });

    logger.info(`✅ DB entry created: ${JSON.stringify(job.toObject(), null, 2)}`);
    logger.info(`⚙️ Processing job ${jobId}...`);

    // Send immediate response
    res.json({
      jobId,
      status: 'processing',
      message: 'File uploaded and processing started',
      statusUrl: `/api/v1/status/${jobId}`
    });

    // Process asynchronously
    (async () => {
      try {
        let results;

        if (ext === '.pdf') {
          logger.info("📄 Detected PDF, running processPdf...");
          results = await processPdf(req.file.path, UPLOAD_FOLDER, jobId);
        } else {
          logger.info("🖼️ Detected image, running processImage...");
          results = await processImage(req.file.path);
        }

        // ✅ Store OCR results as JSON
        const jsonResults = {
          jobId,
          originalFilename: req.file.originalname,
          processedAt: new Date(),
          results: results
        };

        // Save JSON results to temporary file
        const tempJsonFile = path.join(UPLOAD_FOLDER, `${jobId}_results.json`);
        await fs.promises.writeFile(tempJsonFile, JSON.stringify(jsonResults, null, 2));

        // Upload JSON results to Cloudinary
        const uploadedJson = await uploadFile(tempJsonFile, {
          resource_type: 'raw',
          public_id: `ocr_results_${jobId}`,
          format: 'json'
        });

        logger.info(`✅ JSON results uploaded to Cloudinary: ${uploadedJson.secure_url}`);

        // ✅ Generate DOCX file
        const doc = officegen('docx');
        doc.on('error', (err) => {
          logger.error('❌ DOCX generation error:', err);
        });

        if (Array.isArray(results)) {
          results.forEach((pageData, idx) => {
            const pObj = doc.createP();

            // Page header
            pObj.addText(`--- Page ${pageData.page_number || idx + 1} ---`, { 
              bold: true, font_size: 14, font_face: 'Arial'
            });
            pObj.addLineBreak();

            const text = pageData.text || '';
            const cleanedText = cleanArabicText(text);

            if (cleanedText.trim()) {
              cleanedText.split('\n').forEach(line => {
                if (line.trim()) {
                  pObj.addText(line.trim(), { font_size: 12, font_face: 'Arial' });
                  pObj.addLineBreak();
                }
              });
            } else {
              pObj.addText('(لم يتم العثور على نص واضح في هذه الصفحة)', { 
                font_size: 12, font_face: 'Arial', color: 'gray'
              });
              pObj.addLineBreak();
            }

            if (idx < results.length - 1) {
              doc.putPageBreak();
            }
          });
        }

        const tempDocxFile = path.join(UPLOAD_FOLDER, `${jobId}.docx`);
        const out = fs.createWriteStream(tempDocxFile);

        out.on('close', async () => {
          try {
            // ✅ Upload DOCX to Cloudinary
            const uploadedDocx = await uploadFile(tempDocxFile, {
              resource_type: 'raw',
              public_id: `ocr_document_${jobId}`,
              format: 'docx'
            });

            logger.info(`✅ DOCX uploaded to Cloudinary: ${uploadedDocx.secure_url}`);

            // ✅ CRITICAL FIX: Update MongoDB with explicit field names
            console.log(`💾 Updating MongoDB for job: ${jobId}`);
            console.log(`📄 JSON URL to save: ${uploadedJson.secure_url}`);
            console.log(`📄 DOCX URL to save: ${uploadedDocx.secure_url}`);

            const updateResult = await Job.updateOne(
              { jobId: jobId },
              { 
                $set: {
                  status: 'completed',
                  resultUrl: uploadedJson.secure_url,
                  docxUrl: uploadedDocx.secure_url
                }
              }
            );

            console.log(`💾 MongoDB update result:`, updateResult);

            // ✅ Verify the update worked
            const verifyJob = await Job.findOne({ jobId: jobId });
            console.log(`🔍 Job after update:`, JSON.stringify(verifyJob, null, 2));

            if (verifyJob && verifyJob.resultUrl && verifyJob.docxUrl) {
              logger.info(`✅ Job ${jobId} completed and URLs stored successfully`);
              logger.info(`📄 Stored JSON URL: ${verifyJob.resultUrl}`);
              logger.info(`📄 Stored DOCX URL: ${verifyJob.docxUrl}`);
            } else {
              logger.error(`❌ URLs were not stored properly for job ${jobId}`);
              console.error(`❌ Expected URLs but got:`, {
                resultUrl: verifyJob?.resultUrl,
                docxUrl: verifyJob?.docxUrl
              });
            }

            // Cleanup temporary files
            await fs.promises.unlink(req.file.path).catch(err => 
              logger.warn(`Could not delete original file: ${err.message}`)
            );
            await fs.promises.unlink(tempJsonFile).catch(err => 
              logger.warn(`Could not delete temp JSON file: ${err.message}`)
            );
            await fs.promises.unlink(tempDocxFile).catch(err => 
              logger.warn(`Could not delete temp DOCX file: ${err.message}`)
            );

          } catch (err) {
            logger.error(`❌ Error uploading files to Cloudinary for job ${jobId}:`, err);
            console.error(`❌ Full error details:`, err);
            
            // Update job status to failed
            await Job.updateOne(
              { jobId: jobId }, 
              { 
                $set: {
                  status: 'failed',
                  error: `Cloudinary upload failed: ${err.message}`
                }
              }
            );

            // Cleanup on failure
            await Promise.allSettled([
              fs.promises.unlink(tempJsonFile),
              fs.promises.unlink(tempDocxFile)
            ]);
          }
        });

        // Generate the DOCX file
        doc.generate(out);

      } catch (error) {
        logger.error(`❌ Error processing job ${jobId}:`, error);
        console.error(`❌ Processing error details:`, error);
        
        // Update job status to failed
        await Job.updateOne(
          { jobId: jobId }, 
          { 
            $set: {
              status: 'failed',
              error: error.message
            }
          }
        );

        // Cleanup original file on processing failure
        await fs.promises.unlink(req.file.path).catch(() => {});
      }
    })();

  } catch (error) {
    logger.error('Upload error:', error);
    console.error('❌ Upload endpoint error:', error);
    
    // Cleanup uploaded file if there was an error
    if (req.file && req.file.path) {
      await fs.promises.unlink(req.file.path).catch(() => {});
    }
    
    res.status(500).json({ 
      status: 'error',
      error: error.message || 'Internal server error' 
    });
  }
});

// ✅ Alternative approach - if the above doesn't work, try this method
app.post('/api/v1/upload-alt', upload.single('file'), async (req, res) => {
  // ... (same initial code until the MongoDB update part)
  
  // Alternative MongoDB update method:
  try {
    // Method 1: Direct field assignment
    const jobToUpdate = await Job.findOne({ jobId: jobId });
    if (jobToUpdate) {
      jobToUpdate.status = 'completed';
      jobToUpdate.resultUrl = uploadedJson.secure_url;
      jobToUpdate.docxUrl = uploadedDocx.secure_url;
      await jobToUpdate.save();
      
      console.log('✅ Job updated using direct assignment');
    }
  } catch (err) {
    console.error('❌ Alternative update method failed:', err);
  }
});

// ✅ Debug endpoint to check what's in the database
app.get('/api/v1/debug/:jobId', async (req, res) => {
  try {
    const job = await Job.findOne({ jobId: req.params.jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Return raw database document
    res.json({
      message: 'Raw database document',
      job: job.toObject(),
      schema: {
        jobId: typeof job.jobId,
        status: typeof job.status,
        resultUrl: typeof job.resultUrl,
        docxUrl: typeof job.docxUrl,
        createdAt: typeof job.createdAt
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ Fixed status check endpoint
app.get('/api/v1/status/:jobId', async (req, res) => {
  try {
    // Use consistent field name - check both possibilities
    const job = await Job.findOne({ 
      $or: [
        { jobId: req.params.jobId },
        { job_id: req.params.jobId }
      ]
    });

    if (!job) {
      return res.status(404).json({ 
        status: 'error', 
        message: 'Job not found' 
      });
    }

    // Return structured response
    const response = {
      jobId: job.jobId || job.job_id,
      status: job.status,
      originalFilename: job.original_filename,
      createdAt: job.createdAt || job.created_at,
      processedAt: job.processed_at,
      resultJsonUrl: job.resultJsonUrl || job.result_json_url,
      resultDocxUrl: job.resultDocxUrl || job.result_docx_url,
      error: job.error
    };

    res.json(response);

  } catch (error) {
    logger.error('Status check error:', error);
    res.status(500).json({ 
      status: 'error',
      error: error.message || 'Internal server error' 
    });
  }
});

// ✅ Updated download endpoint
app.get('/api/v1/download/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { format = 'json' } = req.query;

    // Find job with consistent field names
    const job = await Job.findOne({ 
      $or: [
        { jobId: jobId },
        { job_id: jobId }
      ]
    });

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.status !== 'completed') {
      return res.status(400).json({ 
        error: 'Job not completed yet', 
        currentStatus: job.status 
      });
    }

    // ✅ Handle DOCX download
    if (['docx', 'word'].includes(format.toLowerCase())) {
      const docxUrl = job.resultDocxUrl || job.result_docx_url;
      
      if (docxUrl) {
        logger.info(`📄 Redirecting to DOCX: ${docxUrl}`);
        return res.redirect(docxUrl);
      } else {
        return res.status(404).json({ 
          error: 'DOCX file not available for this job' 
        });
      }
    }

    // ✅ Handle JSON download (default)
    const jsonUrl = job.resultJsonUrl || job.result_json_url;
    
    if (jsonUrl) {
      logger.info(`📄 Redirecting to JSON: ${jsonUrl}`);
      return res.redirect(jsonUrl);
    } else {
      return res.status(404).json({ 
        error: 'Results not available for this job' 
      });
    }

  } catch (error) {
    logger.error(`Download error: ${error.message}`, { error });
    res.status(500).json({ 
      error: 'Failed to process download',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ✅ Optional: Add endpoint to delete job and its Cloudinary files
app.delete('/api/v1/jobs/:jobId', async (req, res) => {
  try {
    const job = await Job.findOne({ jobId: req.params.jobId });

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Note: Since we're not storing public IDs in this schema,
    // you'd need to extract them from the URLs or modify schema to include them
    // For now, just delete the database record
    
    // Delete job from database
    await Job.deleteOne({ _id: job._id });

    res.json({ 
      message: 'Job deleted successfully',
      jobId: job.jobId
    });

  } catch (error) {
    logger.error('Delete job error:', error);
    res.status(500).json({ 
      error: 'Failed to delete job',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});







// Status check endpoint
// Status check endpoint
app.get('/api/v1/status/:jobId', async (req, res) => {
  try {
    const job = await Job.findOne({ job_id: req.params.jobId });

    if (!job) {
      return res.status(404).json({ status: 'error', message: 'Job not found' });
    }

    res.json(job);

  } catch (error) {
    logger.error('Status check error:', error);
    res.status(500).json({ 
      status: 'error',
      error: error.message || 'Internal server error' 
    });
  }
});


// Download endpoint
// Add this text cleaning function at the top of your file
// Add this text cleaning function at the top of your file
// Add this text cleaning function at the top of your file
// Add this text cleaning function at the top of your file
function cleanArabicText(text) {
  if (!text || typeof text !== 'string') return '';
  
  return text
    // Keep only Arabic letters, Arabic numbers, Western numbers, and specific punctuation
    .replace(/[^\u0600-\u06FF\u0660-\u0669\u06F0-\u06F9\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF0-9\s\.\؛\:\?\-\(\)\/\n]/g, '')
    // Remove sequences of dots and dashes (OCR artifacts)
    .replace(/[\.\-]{3,}/g, ' ') // Remove sequences of 3+ dots or dashes
    .replace(/[:؛]{2,}/g, '؛') // Remove multiple colons/semicolons, keep one semicolon
    .replace(/\?\?+/g, '?') // Remove multiple question marks
    // Remove solo punctuation marks (surrounded by spaces or at word boundaries)
    .replace(/\s\-\s/g, ' ') // Remove solo hyphens
    .replace(/\s\_\s/g, ' ') // Remove solo underscores
    .replace(/\s\(\s/g, ' ') // Remove solo opening parentheses
    .replace(/\s\)\s/g, ' ') // Remove solo closing parentheses
    .replace(/\s\,\s/g, ' ') // Remove solo commas
    // Clean up specific patterns from OCR
    .replace(/\s+\.\s+/g, '. ') // Clean up spaced periods
    .replace(/\s+:\s+/g, ': ') // Clean up spaced colons
    .replace(/\s+؛\s+/g, '؛ ') // Clean up spaced Arabic semicolons
    .replace(/\s+\?\s+/g, '? ') // Clean up spaced question marks
    // Remove standalone numbers or dots at beginning/end of lines
    .replace(/^\d+\s+/gm, '') // Remove numbers at start of lines
    .replace(/\s+\d+$/gm, '') // Remove numbers at end of lines
    .replace(/^\.\s*/gm, '') // Remove dots at start of lines
    .replace(/\s*\.$/, '') // Remove dots at end of text
    // Remove excessive spaces and normalize whitespace
    .replace(/\s+/g, ' ')
    // Split into lines and clean each line individually
    .split('\n')
    .map(line => line.trim())
    .filter(line => {
      if (line.length <= 2) return false;
      // Remove lines that are only punctuation or numbers
      if (/^[\.\-:\?؛\(\)\/\d\s]+$/.test(line)) return false;
      
      // Remove lines with mostly single characters (fragmented text)
      const words = line.split(/\s+/);
      const singleCharWords = words.filter(word => word.length === 1 && /[\u0600-\u06FF]/.test(word));
      const singleCharRatio = singleCharWords.length / words.length;
      
      // If more than 70% of words are single Arabic characters, it's likely fragmented
      if (singleCharRatio > 0.7) return false;
      
      // Remove lines with very fragmented text (many single letters)
      const fragmentedPattern = /^([\u0600-\u06FF]\s+){4,}/;
      if (fragmentedPattern.test(line)) return false;
      
      // Keep lines that have meaningful Arabic content
      const arabicLetters = line.match(/[\u0600-\u06FF]/g);
      if (!arabicLetters || arabicLetters.length < 3) return false;
      
      return true;
    })
    .join('\n')
    .trim();
}

// Your existing download endpoint with text cleaning

// Download endpoint
app.get('/api/v1/download/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { format = 'json' } = req.query;

    const job = await Job.findOne({ job_id: jobId });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.status !== 'completed') {
      return res.status(400).json({ error: 'Job not completed yet' });
    }

    // ✅ If user asks for DOCX
    if (['docx', 'word'].includes(format.toLowerCase())) {
      // If we already uploaded a DOCX to Cloudinary, just redirect
      if (job.result_docx_url) {
        return res.redirect(job.result_docx_url);
      }

      // Otherwise: generate DOCX on the fly
      const data = await fetch(job.result_json_url).then(r => r.json());
      const doc = officegen('docx');

      doc.on('error', (err) => {
        console.error('❌ Error creating Word file:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to generate docx', details: err.message });
        }
      });

      if (Array.isArray(data.results)) {
        data.results.forEach((pageData, idx) => {
          if (pageData.has_text && pageData.text) {
            const pObj = doc.createP();
            
            // Page header
            pObj.addText(`--- Page ${pageData.page_number || idx + 1} ---`, { 
              bold: true, font_size: 14, font_face: 'Arial'
            });
            pObj.addLineBreak(); pObj.addLineBreak();

            // Clean + add text
            const cleanedText = cleanArabicText(pageData.text);
            if (cleanedText.trim()) {
              cleanedText.split('\n').forEach(line => {
                if (line.trim()) {
                  pObj.addText(line.trim(), { font_size: 12, font_face: 'Arial' });
                  pObj.addLineBreak();
                }
              });
            } else {
              pObj.addText('(لم يتم العثور على نص واضح في هذه الصفحة)', { 
                font_size: 12, font_face: 'Arial', color: 'gray'
              });
              pObj.addLineBreak();
            }

            if (idx < data.results.length - 1) {
              doc.putPageBreak();
            }
          }
        });
      }

      // Save locally first
      const tempFile = path.join(UPLOAD_FOLDER, `${jobId}.docx`);
      const out = fs.createWriteStream(tempFile);

      out.on('close', async () => {
        try {
          // ✅ Upload to Cloudinary
          const uploadedDocx = await uploadFile(tempFile);

          // Save URL in MongoDB
          job.result_docx_url = uploadedDocx.secure_url;
          await job.save();

          // Cleanup local temp file
          await fs.promises.unlink(tempFile).catch(() => {});

          // Redirect to Cloudinary URL
          res.redirect(uploadedDocx.secure_url);
        } catch (err) {
          logger.error("Error uploading DOCX to Cloudinary:", err);
          res.status(500).json({ error: 'Failed to upload docx', details: err.message });
        }
      });

      doc.generate(out);
      return; // prevent fallthrough
    }

    // ✅ Default: return JSON result URL (from Cloudinary)
    return res.redirect(job.result_json_url);

  } catch (error) {
    logger.error(`Download error: ${error.message}`, { error });
    if (!res.headersSent) {
      res.status(500).json({ 
        error: 'Failed to process download',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
});


// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ 
    status: 'error',
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message 
  });
});



const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  logger.info("✅ Connected to MongoDB");
}).catch(err => {
  logger.error("❌ MongoDB connection error:", err);
});



// Start server
const startServer = async () => {
  try {
    await ensureDirs();

    // Only start listening if running locally (not in serverless)
    if (require.main === module) {
      app.listen(PORT, () => {
        logger.info(`Server is running on port ${PORT}`);
        console.log(`Server is running on http://localhost:${PORT}`);
        console.log(`Upload directory: ${UPLOAD_FOLDER}`);
        console.log(
          'Allowed origins:',
          process.env.ALLOWED_ORIGINS || 'All origins allowed'
        );
      });

      // Handle graceful shutdown (local only)
      process.on('SIGTERM', () => {
        logger.info('SIGTERM received. Shutting down gracefully');
        process.exit(0);
      });

      process.on('SIGINT', () => {
        logger.info('SIGINT received. Shutting down gracefully');
        process.exit(0);
      });
    }
  } catch (error) {
    logger.error('Failed to start server:', error);
    if (require.main === module) {
      process.exit(1); // only exit if running locally
    } else {
      throw error; // let serverless handle it
    }
  }
};

const frontendPath = path.join(__dirname, "../../frontend/build");
app.use(express.static(frontendPath));

app.get("*", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

// ✅ Then your server start logic
if (require.main === module) {
  startServer();
}

module.exports = app;