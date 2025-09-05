import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Divider,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Typography,
  useTheme,
  useMediaQuery,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  History as HistoryIcon,
  Description as FileIcon,
  ArrowForward as ArrowForwardIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  HourglassEmpty as ProcessingIcon,
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import { useJob } from '../contexts/JobContext';

const FeatureCard = ({ icon, title, description, action }) => (
  <Card 
    variant="outlined" 
    sx={{ 
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      transition: 'transform 0.2s, box-shadow 0.2s',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: 3,
      },
    }}
  >
    <CardContent sx={{ flexGrow: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Box
          sx={{
            backgroundColor: 'primary.light',
            color: 'primary.contrastText',
            borderRadius: '50%',
            width: 48,
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mr: 2,
          }}
        >
          {React.cloneElement(icon, { fontSize: 'large' })}
        </Box>
        <Typography variant="h6" component="h3">
          {title}
        </Typography>
      </Box>
      <Typography variant="body2" color="text.secondary" paragraph>
        {description}
      </Typography>
    </CardContent>
    <Box sx={{ p: 2, pt: 0, mt: 'auto' }}>
      {action}
    </Box>
  </Card>
);

const Home = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { getRecentJobs } = useJob();
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setRecentJobs(getRecentJobs());
      setLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [getRecentJobs]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIcon color="success" fontSize="small" />;
      case 'failed':
        return <ErrorIcon color="error" fontSize="small" />;
      case 'processing':
        return <ProcessingIcon color="primary" fontSize="small" />;
      default:
        return <InfoIcon color="info" fontSize="small" />;
    }
  };

  const getStatusLabel = (status) => {
    return t(`status.${status}`, { defaultValue: status });
  };

  const handleUploadClick = () => {
    navigate('/upload');
  };

  const handleViewAllJobs = () => {
    // Navigate to a jobs history page if you have one
    navigate('/history');
  };

  const handleJobClick = (jobId) => {
    navigate(`/results/${jobId}`);
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
      {/* Hero Section */}
      <Box
        sx={{
          textAlign: 'center',
          mb: 6,
          p: 4,
          borderRadius: 2,
          backgroundColor: 'primary.main',
          color: 'primary.contrastText',
          backgroundImage: 'linear-gradient(135deg, #1976d2 0%, #115293 100%)',
        }}
      >
        <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 'bold' }}>
          {t('home.hero.title')}
        </Typography>
        <Typography variant="h6" component="p" sx={{ mb: 4, maxWidth: '800px', mx: 'auto', opacity: 0.9 }}>
          {t('home.hero.subtitle')}
        </Typography>
        <Button
          variant="contained"
          color="secondary"
          size="large"
          startIcon={<UploadIcon />}
          onClick={handleUploadClick}
          sx={{
            px: 4,
            py: 1.5,
            fontSize: '1.1rem',
            fontWeight: 'bold',
            textTransform: 'none',
            borderRadius: 2,
            boxShadow: 3,
            '&:hover': {
              boxShadow: 6,
            },
          }}
        >
          {t('home.hero.cta')}
        </Button>
      </Box>


      {/* Features Grid */}
      <Box sx={{ mb: 8 }}>
        <Typography variant="h5" component="h2" gutterBottom sx={{ mb: 4, fontWeight: 'bold' }}>
          {t('home.features.title')}
        </Typography>
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <FeatureCard
              icon={<UploadIcon />}
              title={t('home.features.upload.title')}
              description={t('home.features.upload.description')}
              action={
                <Button
                  endIcon={<ArrowForwardIcon />}
                  onClick={handleUploadClick}
                  size="small"
                >
                  {t('common.upload')}
                </Button>
              }
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FeatureCard
              icon={<HistoryIcon />}
              title={t('home.features.history.title')}
              description={t('home.features.history.description')}
              action={
                <Button
                  endIcon={<ArrowForwardIcon />}
                  onClick={handleViewAllJobs}
                  size="small"
                >
                  {t('common.viewHistory')}
                </Button>
              }
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FeatureCard
              icon={<InfoIcon />}
              title={t('home.features.about.title')}
              description={t('home.features.about.description')}
              action={
                <Button
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => {}}
                  size="small"
                >
                  {t('common.learnMore')}
                </Button>
              }
            />
          </Grid>
        </Grid>
      </Box>


      {/* Recent Activity */}
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 'bold' }}>
            {t('home.recentActivity')}
          </Typography>
          {recentJobs.length > 0 && (
            <Button
              size="small"
              endIcon={<ArrowForwardIcon />}
              onClick={handleViewAllJobs}
            >
              {t('common.viewAll')}
            </Button>
          )}
        </Box>


        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : recentJobs.length > 0 ? (
          <Paper variant="outlined">
            <List disablePadding>
              {recentJobs.map((job, index) => (
                <React.Fragment key={job.id}>
                  {index > 0 && <Divider />}
                  <ListItem 
                    button 
                    onClick={() => handleJobClick(job.id)}
                    sx={{
                      '&:hover': {
                        backgroundColor: 'action.hover',
                      },
                    }}
                  >
                    <ListItemIcon>
                      {getStatusIcon(job.status)}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <Typography variant="subtitle1" noWrap sx={{ maxWidth: '60%', mr: 1 }}>
                            {job.filename || t('common.untitled')}
                          </Typography>
                          <Chip
                            label={getStatusLabel(job.status)}
                            size="small"
                            sx={{
                              ml: 1,
                              backgroundColor: job.status === 'completed' 
                                ? 'success.light' 
                                : job.status === 'failed' 
                                  ? 'error.light' 
                                  : 'info.light',
                              color: 'white',
                              fontSize: '0.7rem',
                              height: 20,
                            }}
                          />
                        </Box>
                      }
                      secondary={
                        <Typography variant="body2" color="text.secondary">
                          {formatDistanceToNow(new Date(job.timestamp), { addSuffix: true })}
                        </Typography>
                      }
                    />
                    <ArrowForwardIcon color="action" />
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          </Paper>
        ) : (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="textSecondary">
              {t('home.noRecentActivity')}
            </Typography>
            <Button
              variant="contained"
              color="primary"
              startIcon={<UploadIcon />}
              onClick={handleUploadClick}
              sx={{ mt: 2 }}
            >
              {t('home.uploadFirstDocument')}
            </Button>
          </Paper>
        )}
      </Box>


      {/* Call to Action */}
      <Box sx={{ mt: 8, textAlign: 'center' }}>
        <Typography variant="h5" component="h2" gutterBottom sx={{ fontWeight: 'bold' }}>
          {t('home.cta.title')}
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph sx={{ maxWidth: '700px', mx: 'auto', mb: 3 }}>
          {t('home.cta.description')}
        </Typography>
        <Button
          variant="contained"
          color="primary"
          size="large"
          startIcon={<UploadIcon />}
          onClick={handleUploadClick}
          sx={{
            px: 4,
            py: 1.5,
            fontSize: '1.1rem',
            fontWeight: 'bold',
            textTransform: 'none',
            borderRadius: 2,
          }}
        >
          {t('home.cta.button')}
        </Button>
      </Box>
    </Container>
  );
};

export default Home;
