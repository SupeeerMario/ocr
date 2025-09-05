# Arabic OCR API (Node.js)

A Node.js backend service for extracting Arabic text from PDFs and images using Tesseract.js.

## Features

- Extract text from PDFs and images (PNG, JPG, JPEG)
- Support for Arabic and English languages
- Asynchronous processing with job status tracking
- RESTful API endpoints
- File upload handling
- Logging

## Prerequisites

- Node.js 14.x or higher
- npm or yarn
- Tesseract.js (installed automatically via npm)
- pdf2pic (installed automatically via npm)

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   ```

3. Configure environment variables by creating a `.env` file:
   ```env
   PORT=8000
   NODE_ENV=development
   ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8000
   UPLOAD_DIR=./uploads
   LOG_LEVEL=info
   ```

## Usage

### Development

```bash
npm run dev
# or
yarn dev
```

The server will start on `http://localhost:8000` by default.

### Production

```bash
npm start
# or
yarn start
```

## API Endpoints

### Upload File

- **URL**: `POST /api/v1/upload`
- **Content-Type**: `multipart/form-data`
- **Body**: `file` (PDF or image file)
- **Response**:
  ```json
  {
    "job_id": "unique-job-id",
    "status": "processing",
    "message": "File uploaded and processing started"
  }
  ```

### Check Job Status

- **URL**: `GET /api/v1/status/:jobId`
- **Response**:
  ```json
  {
    "status": "completed",
    "results": [
      {
        "page": 1,
        "text": "Extracted text here...",
        "has_text": true
      }
    ]
  }
  ```

## Error Handling

All error responses follow this format:

```json
{
  "error": "Error message"
}
```

## Logging

Logs are stored in the `logs/` directory:
- `error.log`: Error logs
- `combined.log`: All logs

## License

MIT
