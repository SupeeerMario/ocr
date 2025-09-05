import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Box,
  Menu,
  MenuItem,
  useTheme,
  useMediaQuery,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Divider,
  Avatar,
  Tooltip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Translate as TranslateIcon,
  CloudUpload as UploadIcon,
  Home as HomeIcon,
  History as HistoryIcon,
} from '@mui/icons-material';

const Header = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleLanguageMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    document.documentElement.lang = lng;
    document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
    handleClose();
  };

  const drawer = (
    <Box onClick={handleDrawerToggle} sx={{ textAlign: 'center', width: 250 }}>
      <Typography variant="h6" sx={{ my: 2 }}>
        {t('app.title')}
      </Typography>
      <Divider />
      <List>
        <ListItem button component={RouterLink} to="/">
          <HomeIcon sx={{ ml: 1 }} />
          <ListItemText primary={t('nav.home')} />
        </ListItem>
        <ListItem button component={RouterLink} to="/upload">
          <UploadIcon sx={{ ml: 1 }} />
          <ListItemText primary={t('nav.upload')} />
        </ListItem>
      </List>
    </Box>
  );

  return (
    <AppBar position="static" color="primary" elevation={0}>
      <Toolbar>
        {isMobile && (
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ ml: 1 }}
          >
            <MenuIcon />
          </IconButton>
        )}
        
        <Typography
          variant="h6"
          component={RouterLink}
          to="/"
          sx={{
            flexGrow: 1,
            textDecoration: 'none',
            color: 'inherit',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar
              src="/logo192.png"
              alt="Logo"
              sx={{ width: 32, height: 32, mr: 1 }}
            />
            {t('app.title')}
          </Box>
        </Typography>


        {!isMobile && (
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Button
              color="inherit"
              component={RouterLink}
              to="/"
              startIcon={<HomeIcon />}
            >
              {t('nav.home')}
            </Button>
            <Button
              variant="contained"
              color="secondary"
              component={RouterLink}
              to="/upload"
              startIcon={<UploadIcon />}
              sx={{ ml: 1 }}
            >
              {t('nav.upload')}
            </Button>
          </Box>
        )}

        <Box sx={{ ml: 2 }}>
          <Tooltip title={t('language.change')}>
            <IconButton
              onClick={handleLanguageMenu}
              color="inherit"
              aria-label={t('language.change')}
              size="large"
            >
              <TranslateIcon />
            </IconButton>
          </Tooltip>
          <Menu
            id="language-menu"
            anchorEl={anchorEl}
            open={open}
            onClose={handleClose}
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            keepMounted
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
          >
            <MenuItem onClick={() => changeLanguage('ar')} selected={i18n.language === 'ar'}>
              العربية
            </MenuItem>
            <MenuItem onClick={() => changeLanguage('en')} selected={i18n.language === 'en'}>
              English
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>

      <Drawer
        variant="temporary"
        anchor={i18n.language === 'ar' ? 'right' : 'left'}
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true, // Better open performance on mobile.
        }}
        sx={{
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: 250,
          },
        }}
      >
        {drawer}
      </Drawer>
    </AppBar>
  );
};

export default Header;
