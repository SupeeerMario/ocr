import React from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Container, 
  Box, 
  Typography, 
  Link, 
  Divider,
  useTheme,
  useMediaQuery,
  Grid,
  List,
  ListItem,
  ListItemText,
  IconButton
} from '@mui/material';
import {
  Facebook as FacebookIcon,
  Twitter as TwitterIcon,
  LinkedIn as LinkedInIcon,
  GitHub as GitHubIcon,
  Language as LanguageIcon
} from '@mui/icons-material';

const Footer = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const currentYear = new Date().getFullYear();

  const socialLinks = [
    { icon: <FacebookIcon />, label: 'Facebook', url: '#' },
    { icon: <TwitterIcon />, label: 'Twitter', url: '#' },
    { icon: <LinkedInIcon />, label: 'LinkedIn', url: '#' },
    { icon: <GitHubIcon />, label: 'GitHub', url: '#' },
  ];

  const footerLinks = [
    {
      title: t('navigation.product'),
      items: [
        { text: t('navigation.features'), url: '#' },
        { text: t('navigation.pricing'), url: '#' },
        { text: t('navigation.documentation'), url: '#' },
        { text: t('navigation.releases'), url: '#' },
      ],
    },
    {
      title: t('navigation.company'),
      items: [
        { text: t('navigation.about'), url: '#' },
        { text: t('navigation.blog'), url: '#' },
        { text: t('navigation.careers'), url: '#' },
        { text: t('navigation.press'), url: '#' },
      ],
    },
    {
      title: t('navigation.support'),
      items: [
        { text: t('navigation.helpCenter'), url: '#' },
        { text: t('navigation.contactUs'), url: '#' },
        { text: t('navigation.status'), url: '#' },
        { text: t('navigation.privacy'), url: '#' },
      ],
    },
  ];

  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: theme.palette.background.paper,
        borderTop: `1px solid ${theme.palette.divider}`,
        mt: 'auto',
        py: 6,
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <Box sx={{ mb: 2 }}>
              <Typography variant="h6" color="primary" fontWeight="bold" gutterBottom>
                {t('app.name')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('app.description')}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              {socialLinks.map((social) => (
                <IconButton
                  key={social.label}
                  aria-label={social.label}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  color="inherit"
                  sx={{
                    color: 'text.secondary',
                    '&:hover': {
                      color: 'primary.main',
                      backgroundColor: 'action.hover',
                    },
                  }}
                >
                  {social.icon}
                </IconButton>
              ))}
            </Box>
            <Typography variant="body2" color="text.secondary">
              {t('footer.copyright', { year: currentYear })}
            </Typography>
          </Grid>
          
          {!isMobile && (
            <Grid container item xs={12} md={8} spacing={2}>
              {footerLinks.map((section) => (
                <Grid item xs={12} sm={4} key={section.title}>
                  <Typography 
                    variant="subtitle1" 
                    fontWeight="bold" 
                    gutterBottom
                    sx={{ color: 'text.primary' }}
                  >
                    {section.title}
                  </Typography>
                  <List dense disablePadding>
                    {section.items.map((item) => (
                      <ListItem key={item.text} disableGutters disablePadding>
                        <Link
                          href={item.url}
                          variant="body2"
                          color="text.secondary"
                          underline="hover"
                          sx={{
                            display: 'block',
                            py: 0.5,
                            '&:hover': {
                              color: 'primary.main',
                            },
                          }}
                        >
                          {item.text}
                        </Link>
                      </ListItem>
                    ))}
                  </List>
                </Grid>
              ))}
            </Grid>
          )}
        </Grid>
        
        <Divider sx={{ my: 4 }} />
        
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {t('footer.rightsReserved')}
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Link
              href="#"
              variant="body2"
              color="text.secondary"
              underline="hover"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
              }}
            >
              <LanguageIcon fontSize="small" />
              {t('footer.language')}
            </Link>
            <Link
              href="#"
              variant="body2"
              color="text.secondary"
              underline="hover"
            >
              {t('footer.terms')}
            </Link>
            <Link
              href="#"
              variant="body2"
              color="text.secondary"
              underline="hover"
            >
              {t('footer.privacy')}
            </Link>
            <Link
              href="#"
              variant="body2"
              color="text.secondary"
              underline="hover"
            >
              {t('footer.contact')}
            </Link>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
