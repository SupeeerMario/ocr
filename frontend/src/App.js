import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { prefixer } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';
import { useTranslation } from 'react-i18next';
import i18n, { isRTL } from './i18n';

// Import components
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Upload from './pages/Upload';
import Results from './pages/Results';
import NotFound from './pages/NotFound';

// Import contexts
import { JobProvider } from './contexts/JobContext';

// Create RTL cache
const cacheRtl = createCache({
  key: 'muirtl',
  stylisPlugins: [prefixer, rtlPlugin],
});

const cacheLtr = createCache({
  key: 'muiltr',
  stylisPlugins: [prefixer],
});

const RtlCacheProvider = ({ children, isRtl }) => {
  const cache = isRtl ? cacheRtl : cacheLtr;
  return <CacheProvider value={cache} children={children} />;
};

function App() {
  const { i18n: i18nInstance } = useTranslation();
  const [rtl, setRtl] = useState(isRTL(i18nInstance.language));

  // Handle RTL/LTR direction changes
  useEffect(() => {
    const handleLanguageChange = (lng) => {
      setRtl(isRTL(lng));
    };

    i18n.on('languageChanged', handleLanguageChange);
    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, []);

  // Create theme with RTL support
  const theme = useMemo(
    () =>
      createTheme({
        direction: rtl ? 'rtl' : 'ltr',
        palette: {
          mode: 'light',
          primary: {
            main: '#1976d2',
            light: '#42a5f5',
            dark: '#1565c0',
            contrastText: '#fff',
          },
          secondary: {
            main: '#9c27b0',
            light: '#ba68c8',
            dark: '#7b1fa2',
            contrastText: '#fff',
          },
          error: {
            main: '#d32f2f',
            light: '#ef5350',
            dark: '#c62828',
          },
          warning: {
            main: '#ed6c02',
            light: '#ff9800',
            dark: '#e65100',
          },
          info: {
            main: '#0288d1',
            light: '#03a9f4',
            dark: '#01579b',
          },
          success: {
            main: '#2e7d32',
            light: '#4caf50',
            dark: '#1b5e20',
          },
          background: {
            default: '#f5f5f5',
            paper: '#ffffff',
          },
        },
        typography: {
          fontFamily: rtl
            ? '"Tajawal", "Roboto", "Helvetica", "Arial", sans-serif'
            : '"Roboto", "Helvetica", "Arial", sans-serif',
          h1: {
            fontWeight: 300,
            fontSize: '3.5rem',
            lineHeight: 1.167,
            letterSpacing: '-0.01562em',
          },
          h2: {
            fontWeight: 300,
            fontSize: '2.5rem',
            lineHeight: 1.2,
            letterSpacing: '-0.00833em',
          },
          h3: {
            fontWeight: 400,
            fontSize: '2rem',
            lineHeight: 1.167,
            letterSpacing: '0em',
          },
          h4: {
            fontWeight: 400,
            fontSize: '1.75rem',
            lineHeight: 1.235,
            letterSpacing: '0.00735em',
          },
          h5: {
            fontWeight: 400,
            fontSize: '1.5rem',
            lineHeight: 1.334,
            letterSpacing: '0em',
          },
          h6: {
            fontWeight: 500,
            fontSize: '1.25rem',
            lineHeight: 1.6,
            letterSpacing: '0.0075em',
          },
          subtitle1: {
            fontWeight: 400,
            fontSize: '1rem',
            lineHeight: 1.5,
            letterSpacing: '0.00938em',
          },
          subtitle2: {
            fontWeight: 500,
            fontSize: '0.875rem',
            lineHeight: 1.57,
            letterSpacing: '0.00714em',
          },
          body1: {
            fontWeight: 400,
            fontSize: '1rem',
            lineHeight: 1.5,
            letterSpacing: '0.00938em',
          },
          body2: {
            fontWeight: 400,
            fontSize: '0.875rem',
            lineHeight: 1.43,
            letterSpacing: '0.01071em',
          },
          button: {
            fontWeight: 500,
            fontSize: '0.875rem',
            lineHeight: 1.75,
            letterSpacing: '0.02857em',
            textTransform: 'uppercase',
          },
          caption: {
            fontWeight: 400,
            fontSize: '0.75rem',
            lineHeight: 1.66,
            letterSpacing: '0.03333em',
          },
          overline: {
            fontWeight: 400,
            fontSize: '0.75rem',
            lineHeight: 2.66,
            letterSpacing: '0.08333em',
            textTransform: 'uppercase',
          },
        },
        shape: {
          borderRadius: 4,
        },
        spacing: 8,
        components: {
          MuiCssBaseline: {
            styleOverrides: {
              body: {
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                '& #root': {
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                },
              },
              a: {
                color: 'inherit',
                textDecoration: 'none',
                '&:hover': {
                  textDecoration: 'underline',
                },
              },
              // Add RTL specific styles
              ...(rtl && {
                '.MuiFormLabel-root': {
                  right: 0,
                  left: 'auto',
                  '&.MuiInputLabel-shrink': {
                    transformOrigin: 'top right',
                  },
                },
                '.MuiOutlinedInput-input': {
                  textAlign: 'right',
                },
                '.MuiInputAdornment-positionStart': {
                  marginLeft: '8px',
                  marginRight: 0,
                },
                '.MuiInputAdornment-positionEnd': {
                  marginRight: '8px',
                  marginLeft: 0,
                },
              }),
            },
          },
        },
      }),
    [rtl]
  );

  return (
    <RtlCacheProvider isRtl={rtl}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <JobProvider>
          <Router>
            <div className="App" dir={rtl ? 'rtl' : 'ltr'}>
              <Header />
              <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/upload" element={<Upload />} />
                  <Route path="/results/:jobId" element={<Results />} />
                  <Route path="/history" element={<div>History Page - Coming Soon</div>} />
                  <Route path="/404" element={<NotFound />} />
                  <Route path="*" element={<Navigate to="/404" replace />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </Router>
        </JobProvider>
      </ThemeProvider>
    </RtlCacheProvider>
  );
}

export default App;
