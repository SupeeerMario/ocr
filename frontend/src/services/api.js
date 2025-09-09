import axios from 'axios';

// Use relative path since we have proxy setup in package.json
const API_BASE_URL = '';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error('API Error Response:', {
        status: error.response.status,
        data: error.response.data,
        headers: error.response.headers,
      });
      
      if (error.response.status === 401) {
        console.error('Unauthorized access - please login again');
      }
    } else if (error.request) {
      console.error('API Request Error:', error.request);
    } else {
      console.error('API Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// File Upload
export const uploadFile = async (formData) => {
  try {
    const response = await api.post('/api/v1/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    console.error('Upload failed:', error);
    throw error;
  }
};

// Get Job Status
export const getJobStatus = async (jobId) => {
  try {
    const response = await api.get(`/api/v1/status/${jobId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching job status:', error);
    throw error;
  }
};

// Fixed download functions
export const openJsonResult = (jobId) => {
  const url = `/api/v1/download/${jobId}?format=json`;
  window.open(url, '_blank');
};

export const downloadWordResult = async (jobId, format = 'json') => {
  try {
    const downloadUrl = `${API_BASE_URL}/api/v1/download/${jobId}?format=${format}`;
    
    // Instead of using fetch, create a direct download link
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    return Promise.resolve(); // Return a resolved promise since download is initiated
  } catch (error) {
    console.error('Download failed:', error);
    throw error;
  }
};

// Get Supported Languages
export const getSupportedLanguages = async () => {
  try {
    const response = await api.get('/api/v1/languages');
    return response.data;
  } catch (error) {
    console.error('Error fetching supported languages:', error);
    throw error;
  }
};

export default {
  uploadFile,
  getJobStatus,
  openJsonResult,
  downloadWordResult,
  getSupportedLanguages,
};