import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Typography,
  Button,
  Paper,
  Container,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  CardActions,
  Divider,
} from '@mui/material';
import { CloudUpload as UploadIcon, Description as PdfIcon } from '@mui/icons-material';
import { useDropzone } from 'react-dropzone';
import { useJob } from '../contexts/JobContext';
import { uploadFile } from '../services/api';

const Upload = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { addJob } = useJob();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [file, setFile] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0];
      if (selectedFile.type === 'application/pdf') {
        setFile(selectedFile);
        setError(null);
      } else {
        setError(t('upload.errors.invalidFileType'));
      }
    }
  }, [t]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxFiles: 1,
    multiple: false,
  });

  const handleUpload = async () => {
    if (!file) {
      setError(t('upload.errors.noFileSelected'));
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await uploadFile(formData);
      
      if (response.job_id) {
        // Add to job history
        addJob({
          id: response.job_id,
          filename: file.name,
          status: 'processing',
          timestamp: new Date().toISOString(),
        });

        // Navigate to results page
        navigate(`/results/${response.job_id}`);
      } else {
        throw new Error('No job ID returned from server');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.response?.data?.detail || t('upload.errors.uploadFailed'));
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom align="center">
          {t('upload.title')}
        </Typography>
        <Typography variant="subtitle1" color="textSecondary" paragraph align="center">
          {t('upload.subtitle')}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {!file ? (
          <Paper
            variant="outlined"
            {...getRootProps()}
            sx={{
              p: 4,
              textAlign: 'center',
              cursor: 'pointer',
              border: '2px dashed',
              borderColor: 'divider',
              backgroundColor: 'background.paper',
              '&:hover': {
                borderColor: 'primary.main',
                backgroundColor: 'action.hover',
              },
            }}
          >
            <input {...getInputProps()} />
            <Box sx={{ py: 4 }}>
              <UploadIcon
                color="action"
                sx={{ fontSize: 48, mb: 2, opacity: 0.7 }}
              />
              <Typography variant="h6" gutterBottom>
                {isDragActive
                  ? t('upload.dropzone.active')
                  : t('upload.dropzone.inactive')}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {t('upload.dropzone.supportedFormats')}
              </Typography>
              <Button variant="outlined" sx={{ mt: 2 }}>
                {t('upload.dropzone.browseFiles')}
              </Button>
            </Box>
          </Paper>
        ) : (
          <Card variant="outlined">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PdfIcon color="error" sx={{ fontSize: 40, mr: 2 }} />
                <Box>
                  <Typography variant="subtitle1">{file.name}</Typography>
                  <Typography variant="body2" color="textSecondary">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </Typography>
                </Box>
              </Box>
            </CardContent>
            <Divider />
            <CardActions sx={{ justifyContent: 'flex-end', p: 2 }}>
              <Button onClick={removeFile} color="error">
                {t('common.cancel')}
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={handleUpload}
                disabled={isUploading}
                startIcon={
                  isUploading ? (
                    <CircularProgress size={20} color="inherit" />
                  ) : (
                    <UploadIcon />
                  )
                }
              >
                {isUploading ? t('upload.uploading') : t('upload.uploadButton')}
              </Button>
            </CardActions>
          </Card>
        )}

        <Box sx={{ mt: 4, textAlign: 'center' }}>
          <Typography variant="body2" color="textSecondary">
            {t('upload.privacyNote')}
          </Typography>
        </Box>
      </Box>
    </Container>
  );
};

export default Upload;
