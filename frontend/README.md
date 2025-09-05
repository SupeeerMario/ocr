# Arabic OCR PDF Processing System

A high-performance web application for extracting Arabic text from PDF documents using OCR technology.

## Features

- 📄 Upload and process PDF documents
- 🏗️ Extract Arabic text with high accuracy
- ⚡ Real-time progress tracking
- 🌍 RTL (Right-to-Left) language support
- 📱 Responsive design
- 🔄 Async processing for large files

## Tech Stack

### Frontend
- React 18 with TypeScript
- Tailwind CSS for styling
- Axios for API communication
- React Query for data fetching
- i18next for RTL support

### Backend
- Python 3.10+
- FastAPI
- Tesseract OCR with Arabic language support
- pdf2image for PDF processing
- Uvicorn as ASGI server

## Prerequisites

- Node.js 16+ (for frontend)
- Python 3.10+ (for backend)
- Tesseract OCR with Arabic language pack
- Docker and Docker Compose (for containerized deployment)

## Getting Started

### Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/arabic-ocr-pdf.git
   cd arabic-ocr-pdf
   ```

2. **Backend Setup**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: .\venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. **Frontend Setup**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Environment Variables**
   Create a `.env` file in the backend directory:
   ```
   DEBUG=True
   ALLOWED_ORIGINS=http://localhost:3000
   ```

### Running Locally

1. **Start Backend**
   ```bash
   cd backend
   uvicorn app.main:app --reload
   ```

2. **Start Frontend**
   ```bash
   cd frontend
   npm start
   ```

3. Access the application at `http://localhost:3000`

### Docker Deployment

```bash
docker-compose up --build
```

## API Documentation

Once the backend is running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Tesseract OCR
- FastAPI
- React
- All contributors who have helped shape this project.
