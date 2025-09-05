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
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('API Error Response:', {
        status: error.response.status,
        data: error.response.data,
        headers: error.response.headers,
      });
      
      // Handle specific status codes
      if (error.response.status === 401) {
        // Handle unauthorized access
        // You might want to redirect to login or refresh token
        console.error('Unauthorized access - please login again');
      }
    } else if (error.request) {
      // The request was made but no response was received
      console.error('API Request Error:', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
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

// Open JSON directly in the browser (just open the URL)
export const openJsonResult = (jobId) => {
  const url = `http://localhost:8000/api/v1/download/${jobId}?format=json`;
  window.open(url, '_blank'); // Browser will just show the JSON
};

// Updated function to handle both txt (JSON) and pdf (DOCX) formats
export const downloadWordResult = async (jobId, format = 'docx') => {
  try {
    if (format === 'txt') {
      // For 'txt' format, open JSON in browser
      openJsonResult(jobId);
      return { success: true };
    } else if (format === 'pdf') {
      // For 'pdf' format, download DOCX file
      // Try using the same approach as the working JSON download first
      const url = `http://localhost:8000/api/v1/download/${jobId}?format=docx`;
      
      try {
        // Method 1: Try using axios (same as other API calls)
        const response = await api.get(`/api/v1/download/${jobId}?format=docx`, {
          responseType: 'blob', // Important for file downloads
          timeout: 30000, // 30 second timeout
        });

        // Create download link
        const blob = new Blob([response.data]);
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.setAttribute('download', `${jobId}.docx`);
        document.body.appendChild(link);
        link.click();
        
        // Cleanup
        link.remove();
        window.URL.revokeObjectURL(link.href);

        return { success: true };
      } catch (axiosError) {
        console.log('Axios method failed, trying direct URL approach:', axiosError.message);
        
        // Method 2: Fallback to direct URL approach (like the JSON method)
        try {
          // Just open the URL directly (browser will handle the download)
          const downloadLink = document.createElement('a');
          downloadLink.href = url;
          downloadLink.setAttribute('download', `${jobId}.docx`);
          downloadLink.target = '_blank';
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
          
          return { success: true };
        } catch (directError) {
          console.log('Direct URL method failed, trying fetch with credentials:', directError.message);
          
          // Method 3: Fetch with credentials and CORS handling
          const response = await fetch(url, {
            method: 'GET',
            mode: 'cors', // Explicitly handle CORS
            credentials: 'include', // Include credentials if needed
            headers: {
              'Accept': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document, application/octet-stream, */*',
            },
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error('Download failed response:', response.status, errorText);
            throw new Error(`Download failed: ${response.status} - ${errorText}`);
          }

          const blob = await response.blob();
          
          // Create download link
          const link = document.createElement('a');
          link.href = window.URL.createObjectURL(blob);
          link.setAttribute('download', `${jobId}.docx`);
          document.body.appendChild(link);
          link.click();
          
          // Cleanup
          link.remove();
          window.URL.revokeObjectURL(link.href);

          return { success: true };
        }
      }
    } else {
      throw new Error(`Unsupported format: ${format}`);
    }
  } catch (err) {
    console.error('Download failed:', err);
    throw err; // Re-throw the original error instead of creating a new one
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

// Auth functions (if needed in the future)
export const login = async (credentials) => {
  try {
    const response = await api.post('/api/v1/auth/login', credentials);
    return response.data;
  } catch (error) {
    console.error('Login failed:', error);
    throw error;
  }
};

export const register = async (userData) => {
  try {
    const response = await api.post('/api/v1/auth/register', userData);
    return response.data;
  } catch (error) {
    console.error('Registration failed:', error);
    throw error;
  }
};

export const getCurrentUser = async () => {
  try {
    const response = await api.get('/api/v1/auth/me');
    return response.data;
  } catch (error) {
    console.error('Error fetching current user:', error);
    throw error;
  }
};

export default {
  uploadFile,
  getJobStatus,
  openJsonResult,
  downloadWordResult,
  getSupportedLanguages,
  login,
  register,
  getCurrentUser,
};