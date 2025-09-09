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
// Replace the existing upload endpoint in your index.js
app.post('/api/v1/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        status: 'error',
        error: 'No file uploaded or invalid file type' 
      });
    }

    const jobId = uuidv4();
    
    // ⭐⭐⭐ FIX START: Decode the original filename ⭐⭐⭐
    let originalFilename = req.file.originalname;

    // This is the common pattern for UTF-8 bytes misinterpreted as Latin-1
    // We convert the "garbled" Latin-1 string back to its original UTF-8 bytes
    // and then decode those bytes as proper UTF-8.
    try {
      const latin1Buffer = Buffer.from(req.file.originalname, 'latin1');
      originalFilename = latin1Buffer.toString('utf8');
      logger.info(`Decoded original filename: '${originalFilename}'`);
    } catch (decodeError) {
      logger.warn(`Failed to decode filename from Latin1 to UTF8, using original: ${decodeError.message}`);
      // Fallback to original if decoding fails
    }
    // ⭐⭐⭐ FIX END ⭐⭐⭐

    const ext = path.extname(originalFilename).toLowerCase(); // Use the corrected filename

    logger.info(`Incoming upload request...`);
    logger.info(`File received: ${JSON.stringify(req.file, null, 2)}`);
    logger.info(`Original filename from req.file (RAW): '${req.file.originalname}'`); // Keep raw for comparison
    logger.info(`Generated jobId: ${jobId}, file extension: ${ext}`);
    logger.info("Creating DB entry...");

    // Create DB entry with corrected filename
    const job = await Job.create({
      jobId,
      status: "processing",
      originalFilename: originalFilename  // Store the corrected filename
    });

    logger.info(`DB entry created: ${JSON.stringify(job.toObject(), null, 2)}`);
    logger.info(`Processing job ${jobId}...`);

    // Send immediate response with job_id and corrected filename
    res.json({
      job_id: jobId,
      status: 'processing',
      message: 'File uploaded and processing started',
      statusUrl: `/api/v1/status/${jobId}`,
      originalFilename: originalFilename // Send the corrected filename
    });
    // Process asynchronously
    (async () => {
      try {
        let results;

        if (ext === '.pdf') {
          logger.info("Detected PDF, running processPdf...");
          results = await processPdf(req.file.path, UPLOAD_FOLDER, jobId);
        } else {
          logger.info("Detected image, running processImage...");
          results = await processImage(req.file.path);
        }

        // Store OCR results as JSON
        const jsonResults = {
          jobId,
          originalFilename: originalFilename,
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

        logger.info(`JSON results uploaded to Cloudinary: ${uploadedJson.secure_url}`);

        // Generate DOCX file
        const doc = officegen('docx');
        doc.on('error', (err) => {
          logger.error('DOCX generation error:', err);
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
            // Upload DOCX to Cloudinary
            const uploadedDocx = await uploadFile(tempDocxFile, {
              resource_type: 'raw',
              public_id: `ocr_document_${jobId}`,
              format: 'docx'
            });

            logger.info(`DOCX uploaded to Cloudinary: ${uploadedDocx.secure_url}`);

            // Update MongoDB with all the information
            const updateResult = await Job.updateOne(
              { jobId: jobId },
              { 
                $set: {
                  status: 'completed',
                  resultUrl: uploadedJson.secure_url,
                  docxUrl: uploadedDocx.secure_url,
                  processedAt: new Date()
                }
              }
            );

            console.log(`MongoDB update result:`, updateResult);

            // Verify the update worked
            const verifyJob = await Job.findOne({ jobId: jobId });
            console.log(`Job after update:`, JSON.stringify(verifyJob, null, 2));

            if (verifyJob && verifyJob.resultUrl && verifyJob.docxUrl) {
              logger.info(`Job ${jobId} completed and URLs stored successfully`);
              logger.info(`Stored JSON URL: ${verifyJob.resultUrl}`);
              logger.info(`Stored DOCX URL: ${verifyJob.docxUrl}`);
            } else {
              logger.error(`URLs were not stored properly for job ${jobId}`);
              console.error(`Expected URLs but got:`, {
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
            logger.error(`Error uploading files to Cloudinary for job ${jobId}:`, err);
            console.error(`Full error details:`, err);
            
            // Update job status to failed
            await Job.updateOne(
              { jobId: jobId }, 
              { 
                $set: {
                  status: 'failed',
                  error: `Cloudinary upload failed: ${err.message}`,
                  processedAt: new Date()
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
        logger.error(`Error processing job ${jobId}:`, error);
        console.error(`Processing error details:`, error);
        
        // Update job status to failed
        await Job.updateOne(
          { jobId: jobId }, 
          { 
            $set: {
              status: 'failed',
              error: error.message,
              processedAt: new Date()
            }
          }
        );

        // Cleanup original file on processing failure
        await fs.promises.unlink(req.file.path).catch(() => {});
      }
    })();

  } catch (error) {
    logger.error('Upload error:', error);
    console.error('Upload endpoint error:', error);
    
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

// Status check endpoint
app.get('/api/v1/status/:jobId', async (req, res) => {
  try {
    // Use consistent field name from schema
    const job = await Job.findOne({ jobId: req.params.jobId });

    if (!job) {
      return res.status(404).json({ 
        status: 'error', 
        message: 'Job not found' 
      });
    }

    // Return response with field names that frontend expects
    const response = {
      job_id: job.jobId,
      status: job.status,
      original_filename: job.originalFilename || 'Unknown file',
      processed_at: job.createdAt,
      results: job.results || [],
      error: job.error,
      createdAt: job.createdAt,
      jobId: job.jobId,
      resultUrl: job.resultUrl,
      docxUrl: job.docxUrl
    };

    // If job is completed but results aren't in DB, fetch from Cloudinary
    if (job.status === 'completed' && job.resultUrl && !response.results.length) {
      try {
        const fetch = require('node-fetch') || (await import('node-fetch')).default;
        const cloudinaryResponse = await fetch(job.resultUrl);
        if (cloudinaryResponse.ok) {
          const cloudinaryData = await cloudinaryResponse.json();
          response.results = cloudinaryData.results || [];
          response.original_filename = cloudinaryData.originalFilename || response.original_filename;
          response.processed_at = cloudinaryData.processedAt || response.processed_at;
        }
      } catch (fetchError) {
        logger.warn(`Could not fetch results from Cloudinary: ${fetchError.message}`);
      }
    }

    res.json(response);

  } catch (error) {
    logger.error('Status check error:', error);
    res.status(500).json({ 
      status: 'error',
      error: error.message || 'Internal server error' 
    });
  }
});

// Download endpoint
// Download endpoint - Replace the existing one in your index.js
app.get('/api/v1/download/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { format = 'json' } = req.query;

    logger.info(`Download request for job ${jobId} with format: ${format}`);

    const job = await Job.findOne({ jobId: jobId });
    
    if (!job) {
      logger.error(`Job not found: ${jobId}`);
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.status !== 'completed') {
      logger.error(`Job not completed: ${jobId}, current status: ${job.status}`);
      return res.status(400).json({ 
        error: 'Job not completed yet', 
        currentStatus: job.status 
      });
    }

    // Set appropriate headers for download
    const filename = job.originalFilename || 'document';
    
    // Handle DOCX download
    if (['docx', 'word', 'pdf'].includes(format.toLowerCase())) {
      const docxUrl = job.docxUrl;
      
      if (docxUrl) {
        // Set download headers before redirect
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.docx"`);
        logger.info(`Redirecting to DOCX: ${docxUrl}`);
        return res.redirect(302, docxUrl);
      } else {
        logger.error(`DOCX URL not available for job ${jobId}`);
        return res.status(404).json({ 
          error: 'DOCX file not available for this job'
        });
      }
    }

    // Handle JSON download (default)
    const jsonUrl = job.resultUrl;
    
    if (jsonUrl) {
      // Set download headers before redirect
      res.setHeader('Content-Disposition', `attachment; filename="${filename}_results.json"`);
      logger.info(`Redirecting to JSON: ${jsonUrl}`);
      return res.redirect(302, jsonUrl);
    } else {
      logger.error(`JSON URL not available for job ${jobId}`);
      return res.status(404).json({ 
        error: 'Results not available for this job'
      });
    }

  } catch (error) {
    logger.error(`Download error for job ${req.params.jobId}: ${error.message}`, { error });
    res.status(500).json({ 
      error: 'Failed to process download',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Add this text cleaning function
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

// MongoDB connection with fixed deprecation warnings
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    logger.info("Connected to MongoDB");
  })
  .catch(err => {
    logger.error("MongoDB connection error:", err);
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
      process.exit(1);
    } else {
      throw error;
    }
  }
};

// Frontend serving with error handling
const frontendPath = path.join(__dirname, "../../frontend/build");

// Check if build exists before trying to serve it
if (fs.existsSync(frontendPath) && fs.existsSync(path.join(frontendPath, 'index.html'))) {
  app.use(express.static(frontendPath));
  
  app.get("*", (req, res, next) => {
    // Skip API routes
    if (req.path.startsWith('/api/')) {
      return next();
    }
    
    res.sendFile(path.join(frontendPath, "index.html"), (err) => {
      if (err) {
        logger.warn('Could not serve index.html:', err.message);
        res.status(500).send('Frontend not available');
      }
    });
  });
  
  logger.info('Serving React frontend from:', frontendPath);
} else {
  logger.info('Frontend build not found - serving API only');
}

// Start server
if (require.main === module) {
  startServer();
}

module.exports = app;