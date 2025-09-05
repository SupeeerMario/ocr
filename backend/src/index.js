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
app.post('/api/v1/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        status: 'error',
        error: 'No file uploaded or invalid file type' 
      });
    }

    const jobId = uuidv4();
    const resultFile = path.join(UPLOAD_FOLDER, `${jobId}.json`);
    const ext = path.extname(req.file.originalname).toLowerCase();
    
    logger.info(`Starting job ${jobId} for file: ${req.file.originalname}`);
    
    // Process the file asynchronously
    (async () => {
      try {
        let results;
        
        if (ext === '.pdf') {
          logger.info(`Processing PDF: ${req.file.path}`);
          results = await processPdf(req.file.path, UPLOAD_FOLDER, jobId);
        } else {
          logger.info(`Processing image: ${req.file.path}`);
          results = await processImage(req.file.path);
        }
        
        // Save results to file
        const resultData = {
          status: 'completed',
          job_id: jobId,
          original_filename: req.file.originalname,
          results,
          processed_at: new Date().toISOString()
        };
        
        await fs.promises.writeFile(resultFile, JSON.stringify(resultData, null, 2));
        logger.info(`Job ${jobId} completed successfully`);
        
        // Clean up the uploaded file after successful processing
        await fs.promises.unlink(req.file.path).catch(err => {
          logger.warn(`Could not delete temporary file ${req.file.path}:`, err);
        });
        
      } catch (error) {
        logger.error(`Error processing file ${req.file.originalname}:`, error);
        
        // Save error to result file
        const errorData = {
          status: 'failed',
          job_id: jobId,
          error: error.message,
          processed_at: new Date().toISOString()
        };
        
        await fs.promises.writeFile(resultFile, JSON.stringify(errorData, null, 2))
          .catch(err => logger.error('Failed to write error result:', err));
      }
    })();
    
    res.json({
      job_id: jobId,
      status: 'processing',
      message: 'File uploaded and processing started',
      status_url: `/api/v1/status/${jobId}`
    });
    
  } catch (error) {
    logger.error('Upload error:', error);
    res.status(500).json({ 
      status: 'error',
      error: error.message || 'Internal server error' 
    });
  }
});

// Status check endpoint
app.get('/api/v1/status/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const resultFile = path.join(UPLOAD_FOLDER, `${jobId}.json`);
    
    try {
      const data = await readFile(resultFile, 'utf8');
      const result = JSON.parse(data);
      res.json(result);
    } catch (err) {
      if (err.code === 'ENOENT') {
        res.json({ 
          status: 'processing', 
          job_id: jobId,
          message: 'Job is still processing' 
        });
      } else {
        throw err;
      }
    }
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
app.get('/api/v1/download/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { format = 'json' } = req.query;
    const resultFile = path.join(UPLOAD_FOLDER, `${jobId}.json`);

    if (!fs.existsSync(resultFile)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const data = JSON.parse(await readFile(resultFile, 'utf8'));

    if (['docx', 'word'].includes(format.toLowerCase())) {
      const doc = officegen('docx');

      // ✅ Proper error handler for officegen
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
            
            // Add page header
            pObj.addText(`--- Page ${pageData.page_number || pageData.page || idx + 1} ---`, { 
              bold: true, 
              font_size: 14, 
              font_face: 'Arial'
            });
            pObj.addLineBreak();
            pObj.addLineBreak();

            // Clean the text before adding it to the document
            const cleanedText = cleanArabicText(pageData.text);
            
            if (cleanedText.trim()) {
              // Split into lines and add each line
              cleanedText.split('\n').forEach(line => {
                const trimmedLine = line.trim();
                if (trimmedLine) {
                  pObj.addText(trimmedLine, { 
                    font_size: 12, 
                    font_face: 'Arial'
                  });
                  pObj.addLineBreak();
                }
              });
            } else {
              // If no clean text remains, show a message
              pObj.addText('(لم يتم العثور على نص واضح في هذه الصفحة)', { 
                font_size: 12, 
                font_face: 'Arial',
                color: 'gray'
              });
              pObj.addLineBreak();
            }

            // Add page break between pages (except for last page)
            if (idx < data.results.length - 1) {
              doc.putPageBreak();
            }
          }
        });
      }

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${jobId}.docx"`
      );

      // ✅ Generate docx and stream to response
      doc.generate(res, {
        finalize: () => console.log('✅ Word file created successfully'),
        error: (err) => console.error('❌ Error during generation:', err)
      });

      return; // stop here, don't fall through
    }

    // fallback: serve raw JSON
    res.json(data);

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

// Run server only if this file is executed directly (local dev)
if (require.main === module) {
  startServer();
}

// Export app for serverless
module.exports = app;


startServer();

module.exports = app; // For testing
