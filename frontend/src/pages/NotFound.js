import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  Box, 
  Button, 
  Container, 
  Typography, 
  Paper,
  useTheme,
  useMediaQuery
} from '@mui/material';
import { Home as HomeIcon, ArrowBack as ArrowBackIcon } from '@mui/icons-material';

const NotFound = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Container component="main" maxWidth="md">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '80vh',
          py: 8,
        }}
      >
        <Paper
          elevation={isMobile ? 0 : 3}
          sx={{
            p: isMobile ? 2 : 6,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            maxWidth: 600,
            textAlign: 'center',
            backgroundColor: isMobile ? 'transparent' : 'background.paper',
          }}
        >
          <Typography
            variant="h1"
            sx={{
              fontSize: isMobile ? '8rem' : '12rem',
              fontWeight: 700,
              lineHeight: 1,
              background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              mb: 2,
            }}
          >
            404
          </Typography>
          
          <Typography 
            variant="h4" 
            component="h1" 
            gutterBottom
            sx={{
              fontWeight: 700,
              mb: 2,
            }}
          >
            {t('notFound.title')}
          </Typography>
          
          <Typography 
            variant="body1" 
            color="text.secondary"
            sx={{
              mb: 4,
              maxWidth: 500,
              mx: 'auto',
            }}
          >
            {t('notFound.message')}
          </Typography>
          
          <Box
            sx={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              gap: 2,
              width: '100%',
              maxWidth: 400,
              '& > *': {
                flex: isMobile ? 'none' : 1,
              },
            }}
          >
            <Button
              variant="outlined"
              size="large"
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate(-1)}
              fullWidth={isMobile}
              sx={{
                py: 1.5,
                textTransform: 'none',
                fontWeight: 500,
              }}
            >
              {t('notFound.goBack')}
            </Button>
            
            <Button
              variant="contained"
              size="large"
              startIcon={<HomeIcon />}
              onClick={() => navigate('/')}
              fullWidth={isMobile}
              sx={{
                py: 1.5,
                textTransform: 'none',
                fontWeight: 500,
              }}
            >
              {t('notFound.goHome')}
            </Button>
          </Box>
          
          <Box 
            component="img"
            src="/images/404-illustration.svg" 
            alt="404 Not Found"
            sx={{
              mt: 6,
              maxWidth: '100%',
              height: 'auto',
              maxHeight: 200,
            }}
            onError={(e) => {
              // Fallback if image fails to load
              e.target.style.display = 'none';
            }}
          />
        </Paper>
      </Box>
    </Container>
  );
};

export default NotFound;
