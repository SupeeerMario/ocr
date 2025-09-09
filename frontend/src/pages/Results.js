import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Typography,
  Container,
  Paper,
  CircularProgress,
  Alert,
  Button,
  Divider,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Card,
  CardContent,
  CardHeader,
  Avatar,
  Snackbar,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  PictureAsPdf as PdfIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  HourglassEmpty as ProcessingIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  ContentCopy as CopyIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { getJobStatus, downloadWordResult } from '../services/api';
import { useJob } from '../contexts/JobContext';

const Results = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { updateJob } = useJob();
  const [activeTab, setActiveTab] = useState(0);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [showCopySuccess, setShowCopySuccess] = useState(false);

  const fetchJobStatus = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const data = await getJobStatus(jobId);
      setJob(data);
      
      // Update job in context
      if (data.status) {
        updateJob(jobId, { status: data.status });
      }
      
      setError(null);
    } catch (err) {
      console.error('Error fetching job status:', err);
      setError(err.response?.data?.detail || t('results.errors.fetchFailed'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (jobId) {
      fetchJobStatus();
      
      // Set up polling if job is still processing
      let interval;
      if (job?.status === 'processing') {
        interval = setInterval(() => fetchJobStatus(false), 5000);
      }
      
      return () => clearInterval(interval);
    }
  }, [jobId, job?.status]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchJobStatus(false);
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleDownload = async (format = 'json') => {
    try {
      setDownloadLoading(true);
      setError(null);
      
      console.log(`Downloading in format: ${format}`);
      
      let downloadUrl;
      
      // Get the direct URL from job data
      if (['docx', 'word', 'pdf'].includes(format.toLowerCase())) {
        downloadUrl = job.docxUrl;
        if (!downloadUrl) {
          setError(t('results.errors.downloadFailed') + ': DOCX file not available');
          return;
        }
      } else {
        downloadUrl = job.resultUrl;
        if (!downloadUrl) {
          setError(t('results.errors.downloadFailed') + ': JSON file not available');
          return;
        }
      }
      
      // Create direct download link
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.style.display = 'none';
      link.target = '_blank';
      // Optional: Add download attribute to suggest filename
      if (format === 'docx') {
        link.download = `${job.originalFilename || 'document'}.docx`;
      } else {
        link.download = `${job.originalFilename || 'document'}_results.json`;
      }
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
    } catch (err) {
      console.error('Download failed:', err);
      setError(t('results.errors.downloadFailed'));
    } finally {
      setDownloadLoading(false);
    }
  };

  const handleCopyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setShowCopySuccess(true);
    } catch (err) {
      console.error('Copy failed:', err);
      setError(t('common.copyFailed') || 'Failed to copy to clipboard');
    }
  };

  const getStatusIcon = () => {
    switch (job?.status) {
      case 'completed':
        return <CheckCircleIcon color="success" sx={{ fontSize: 40 }} />;
      case 'failed':
        return <ErrorIcon color="error" sx={{ fontSize: 40 }} />;
      case 'processing':
        return <ProcessingIcon color="primary" sx={{ fontSize: 40 }} />;
      default:
        return null;
    }
  };

  const getStatusText = () => {
    switch (job?.status) {
      case 'completed':
        return t('results.status.completed');
      case 'failed':
        return t('results.status.failed');
      case 'processing':
        return t('results.status.processing');
      default:
        return t('results.status.unknown');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !job) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || t('results.errors.jobNotFound')}
        </Alert>
        <Button
          variant="outlined"
          startIcon={<BackIcon />}
          onClick={() => navigate('/')}
        >
          {t('common.backToHome')}
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={() => navigate('/')} sx={{ mr: 2 }}>
          <BackIcon />
        </IconButton>
        <Typography variant="h4" component="h1">
          {t('results.title')}
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title={t('common.refresh')}>
          <IconButton onClick={handleRefresh} disabled={refreshing}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card variant="outlined" sx={{ mb: 4 }}>
        <CardHeader
          avatar={
            <Avatar>
              <PdfIcon />
            </Avatar>
          }
          title={job.original_filename || t('results.unknownFilename')}
          subheader={job.processed_at ? format(new Date(job.processed_at), 'PPpp') : ''}
          action={
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {job.status === 'completed' && (
                <>
                  <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={() => handleDownload('json')}
                    disabled={downloadLoading}
                    sx={{ mr: 1 }}
                  >
                    {downloadLoading ? (
                      <CircularProgress size={16} sx={{ mr: 1 }} />
                    ) : null}
                    {t('results.downloadTxt')}
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={() => handleDownload('docx')}
                    disabled={downloadLoading}
                  >
                    {downloadLoading ? (
                      <CircularProgress size={16} sx={{ mr: 1 }} />
                    ) : null}
                    {t('results.downloadPdf')}
                  </Button>
                </>
              )}
            </Box>
          }
        />
        <Divider />
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            {getStatusIcon()}
            <Box sx={{ ml: 2 }}>
              <Typography variant="h6">{getStatusText()}</Typography>
              {job.status === 'processing' && (
                <Typography variant="body2" color="textSecondary">
                  {t('results.processingMessage')}
                </Typography>
              )}
            </Box>
          </Box>

          {job.error && (
            <Alert severity="error" sx={{ mt: 2, mb: 2 }}>
              {job.error}
            </Alert>
          )}
        </CardContent>
      </Card>

      {job.status === 'completed' && job.results && (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
            variant="scrollable"
            scrollButtons="auto"
            sx={{ mb: 3 }}
          >
            {job.results.map((result, index) => (
              <Tab
                key={index}
                label={`${t('results.page')} ${result.page_number}`}
                icon={result.has_text ? <CheckCircleIcon fontSize="small" color="success" /> : <ErrorIcon fontSize="small" color="error" />}
                iconPosition="start"
              />
            ))}
          </Tabs>

          <Box sx={{ mt: 2 }}>
            {job.results[activeTab] && (
              <>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="subtitle1">
                    {t('results.page')} {job.results[activeTab].page_number}
                  </Typography>
                  <Box>
                    <Tooltip title={t('common.copy')}>
                      <IconButton
                        onClick={() => handleCopyToClipboard(job.results[activeTab].text)}
                        size="small"
                        sx={{ ml: 1 }}
                      >
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 3,
                    minHeight: 200,
                    maxHeight: '60vh',
                    overflowY: 'auto',
                    whiteSpace: 'pre-wrap',
                    direction: 'rtl', // Right-to-left for Arabic text
                    textAlign: 'right',
                    fontFamily: 'Tajawal, Arial, sans-serif',
                    fontSize: '1.1rem',
                    lineHeight: 1.8,
                  }}
                >
                  {job.results[activeTab].text || t('results.noTextFound')}
                </Paper>
              </>
            )}
          </Box>
        </Paper>
      )}

      {/* Success notification for copy action */}
      <Snackbar
        open={showCopySuccess}
        autoHideDuration={3000}
        onClose={() => setShowCopySuccess(false)}
        message={t('common.copiedToClipboard') || 'Copied to clipboard!'}
      />
    </Container>
  );
};

export default Results;