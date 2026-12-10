import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import './adminPremium.css';
import './fullSiteApproved.css';
import {
  AppBar,
  Autocomplete,
  TextField,
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import HealthAndSafetyOutlined from '@mui/icons-material/HealthAndSafetyOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS, ROLE_META } from '../../config/navigation';

const SIDEBAR_WIDTH = 296;
const SIDEBAR_BG = '#00333A';
const ACTIVE_BG = 'linear-gradient(100deg, #087e7a, #06b9a8)';
const ACTIVE_BORDER = '#14B8A6';
const INACTIVE_TEXT = '#D2E9EA';

function RoleBadge({ roleMeta }) {
  return (
    <Typography
      component="span"
      sx={{
        display: 'inline-block',
        px: 1,
        py: 0.25,
        borderRadius: 999,
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: '0.03em',
        lineHeight: 1.4,
        color: roleMeta.badgeText,
        bgcolor: roleMeta.badgeBg,
      }}
    >
      {roleMeta.label}
    </Typography>
  );
}

function SidebarContent({ navItems, roleMeta, user, initial, onNavigate, onLogoutClick }) {
  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: SIDEBAR_BG,
        color: '#FFFFFF',
        backgroundImage: 'linear-gradient(160deg,#003f43 0%,#002f35 65%,#005f5c 100%)',
      }}
    >
      <Box sx={{ px: 2.4, pt: 3, pb: 2.2, display: 'flex', alignItems: 'center', gap: 1.05 }}>
        <HealthAndSafetyOutlined sx={{ color: '#37F5E5', fontSize: 37, filter: 'drop-shadow(0 2px 6px rgba(29,245,226,.35))' }} />
        <Box>
        <Typography sx={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', color: '#FFFFFF', lineHeight: 1 }}>
          ClaimGuard
        </Typography>
        <Typography sx={{ fontSize: 9.5, color: '#C3E7E5', mt: 0.4 }}>Clinical Claim Risk Screening</Typography>
        </Box>
      </Box>

      <Box component="nav" sx={{ px: 1.9, pt: 1, flex: 1, overflowY: 'auto' }}>
        <List sx={{ p: 0 }}>
          {navItems.map((item, index) => (
            <Box key={item.path}>
              {((roleMeta.label === 'Admin' && (index === 1 || index === 5)) || (roleMeta.label !== 'Admin' && index === 0)) && (
                <Typography sx={{ mt:index === 0 ? 1 : 2.5, mb:.7, px:1, fontSize:9.5, color:'#b1d8d9', fontWeight:800, letterSpacing:'.08em', textTransform:'uppercase' }}>
                  {roleMeta.label !== 'Admin' ? 'Workspace' : index === 1 ? 'Claims Management' : 'Rules & Administration'}
                </Typography>
              )}
              <ListItem disablePadding sx={{ mb: 0.35 }}>
              <NavLink to={item.path} end={Boolean(item.end)} style={{ textDecoration: 'none', display: 'block', width: '100%' }}>
                {({ isActive }) => (
                  <ListItemButton
                    onClick={onNavigate}
                    sx={{
                      px: 1.2,
                      py: 0.7,
                      minHeight: 36,
                      borderRadius: 2,
                      borderLeft: `3px solid ${isActive ? '#38F5E3' : 'transparent'}`,
                      background: isActive ? ACTIVE_BG : 'transparent',
                      boxShadow: isActive ? '0 6px 18px rgba(0, 22, 30, .22)' : 'none',
                      color: isActive ? '#FFFFFF' : INACTIVE_TEXT,
                      transition:
                        'background-color 200ms ease, border-color 200ms ease, color 200ms ease',
                      '&:hover': {
                        background: isActive ? ACTIVE_BG : 'rgba(148, 220, 218, 0.13)',
                        color: isActive ? '#FFFFFF' : '#E2E8F0',
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 30, color: 'inherit' }}>
                      <item.icon sx={{ fontSize: 17 }} />
                    </ListItemIcon>
                    <Typography sx={{ fontSize: 12.5, fontWeight: 650, color: 'inherit' }}>
                      {item.label}
                    </Typography>
                  </ListItemButton>
                )}
              </NavLink>
              </ListItem>
            </Box>
          ))}
        </List>
      </Box>

      <Box className="cg-reference-pulse" aria-hidden="true">
        <svg viewBox="0 0 180 55" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M1 35H43L51 27L59 43L67 16L75 36H105" stroke="#2bebdc" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M105 35H130L137 27L144 43L153 19L159 35H179" stroke="#2bebdc" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M90 6l18 7v12c0 13-8 20-18 26-10-6-18-13-18-26V13l18-7Z" fill="#00595c" stroke="#73f9ed" strokeWidth="2"/>
          <path d="M90 15v24M78 27h24" stroke="#a7fffa" strokeWidth="3" strokeLinecap="round"/>
        </svg>
      </Box>

      <Box
        className="cg-sidebar-profile"
        sx={{
          m: 2,
          mt: 1,
          p: 1.5,
          borderRadius: 1.5,
          bgcolor: 'rgba(255, 255, 255, 0.04)',
          border: '1px solid rgba(148, 163, 184, 0.15)',
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Avatar
            sx={{
              width: 36,
              height: 36,
              bgcolor: 'rgba(20, 184, 166, 0.18)',
              color: '#2DD4BF',
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            {initial}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              sx={{
                color: '#F1F5F9',
                fontSize: 13.5,
                fontWeight: 600,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {user?.username}
            </Typography>
            <Box sx={{ mt: 0.5 }}>
              <RoleBadge roleMeta={roleMeta} />
            </Box>
          </Box>
          <Tooltip title="Log out">
            <IconButton
              onClick={onLogoutClick}
              size="small"
              aria-label="Log out"
              sx={{
                color: INACTIVE_TEXT,
                transition: 'color 200ms ease, background-color 200ms ease',
                '&:hover': {
                  color: '#FCA5A5',
                  backgroundColor: 'rgba(148, 163, 184, 0.12)',
                },
              }}
            >
              <LogoutOutlined sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Box>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // The approved Admin visual language is shared by all authenticated workspaces.
  // This changes only presentation: roles, routes and existing actions stay intact.
  const isWorkspace = ['ADMIN', 'DOCTOR', 'BILLING_STAFF'].includes(user?.role);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [topSearch, setTopSearch] = useState('');
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const role = user?.role;
  const navItems = NAV_ITEMS[role] ?? [];
  const roleMeta = ROLE_META[role] ?? ROLE_META.ADMIN;
  const initial = user?.username?.[0]?.toUpperCase() ?? '?';

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const openLogoutDialog = () => {
    setMenuAnchor(null);
    setLogoutDialogOpen(true);
  };

  const confirmLogout = () => {
    setLogoutDialogOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const sidebar = (
    <SidebarContent
      navItems={navItems}
      roleMeta={roleMeta}
      user={user}
      initial={initial}
      onNavigate={() => setDrawerOpen(false)}
      onLogoutClick={openLogoutDialog}
    />
  );

  return (
    <Box className={isWorkspace ? `cg-admin-shell cg-role-${String(role).toLowerCase().replaceAll('_', '-')}` : undefined} sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box sx={{ display: { xs: 'none', md: 'block' }, flexShrink: 0, width: SIDEBAR_WIDTH }}>
        <Box sx={{ position: 'fixed', top: 0, left: 0, bottom: 0, width: SIDEBAR_WIDTH }}>
          {sidebar}
        </Box>
      </Box>

      <Drawer
        variant="temporary"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            width: SIDEBAR_WIDTH,
            bgcolor: SIDEBAR_BG,
            boxSizing: 'border-box',
          },
        }}
      >
        {sidebar}
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          elevation={0}
          color="inherit"
          sx={{
            bgcolor: isWorkspace ? 'rgba(245,253,255,.78)' : '#FFFFFF',
            backdropFilter: isWorkspace ? 'blur(16px)' : 'none',
            color: 'text.primary',
            borderBottom: '1px solid rgba(144,213,222,.38)',
          }}
        >
          <Toolbar sx={{ minHeight: 64, px: { xs: 2, md: 4 }, gap: 2 }}>
            <IconButton
              edge="start"
              aria-label="Open navigation"
              onClick={() => setDrawerOpen(true)}
              sx={{ display: { md: 'none' }, color: 'text.primary', mr: 0.5 }}
            >
              <MenuIcon sx={{ fontSize: 22 }} />
            </IconButton>

            {isWorkspace ? (
              <Autocomplete
                className="cg-reference-topbar-search"
                options={navItems}
                getOptionLabel={(item) => item.label}
                inputValue={topSearch}
                onInputChange={(_event, value) => setTopSearch(value)}
                onChange={(_event, item) => { if (item) { navigate(item.path); setTopSearch(''); } }}
                size="small"
                blurOnSelect
                renderInput={(params) => (
                  <TextField {...params} placeholder="Search pages: claims, patients, rules..." aria-label="Navigate to a ClaimGuard page" InputProps={{...params.InputProps, startAdornment:<SearchOutlined sx={{fontSize:18,color:'#16667a',mr:1}}/>}} />
                )}
                noOptionsText="No matching page"
              />
            ) : null}

            <Box sx={{ flexGrow: 1 }} />

            <Box sx={{display:{xs:'none',sm:'flex'},flexDirection:'column',alignItems:'flex-end'}}>
              <Typography sx={{fontSize:13,fontWeight:800,color:'#0d3144'}}>{user?.username}</Typography>
              <Typography sx={{fontSize:10.5,fontWeight:600,color:'#32687a'}}>{roleMeta.label} · {today}</Typography>
            </Box>
            <Divider
              orientation="vertical"
              flexItem
              sx={{ display: { xs: 'none', sm: 'block' }, my: 1 }}
            />

            <IconButton
              onClick={(event) => setMenuAnchor(event.currentTarget)}
              size="small"
              aria-label="Account menu"
              sx={{
                p: 0.5,
                border: '1px solid #E2E8F0',
                borderRadius: '50%',
                transition: 'border-color 200ms ease',
                '&:hover': { borderColor: '#CBD5E1', backgroundColor: 'transparent' },
              }}
            >
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  bgcolor: 'rgba(15, 118, 110, 0.12)',
                  color: '#0F766E',
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                {initial}
              </Avatar>
            </IconButton>

            <Menu
              anchorEl={menuAnchor}
              open={Boolean(menuAnchor)}
              onClose={() => setMenuAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              slotProps={{ paper: { sx: { mt: 1, minWidth: 200, borderRadius: 2 } } }}
            >
              <Box sx={{ px: 2, py: 1.25 }}>
                <Typography sx={{ fontSize: 12.5, fontWeight: 650, color: 'text.primary' }}>
                  {user?.username}
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <RoleBadge roleMeta={roleMeta} />
                </Box>
              </Box>
              <Divider />
              <MenuItem
                onClick={openLogoutDialog}
                sx={{ py: 1.25, gap: 1.5, color: 'text.primary', fontSize: 14 }}
              >
                <LogoutOutlined sx={{ fontSize: 18, color: 'text.secondary' }} />
                Logout
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box component="main" className={isWorkspace ? 'cg-admin-main' : undefined} sx={{ flex: 1, px: { xs: 1.5, sm: 2.5, md: 3 }, py: { xs: 2, md: 2.5 } }}>
          <Box sx={{ width: '100%', maxWidth: 1550, mx: 'auto' }}>
            <Outlet />
          </Box>
        </Box>
      </Box>

      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontSize: 18, fontWeight: 700 }}>Log out of ClaimGuard?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontSize: 14 }}>
            You will need to sign in again to access your clinic workspace.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={() => setLogoutDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained" onClick={confirmLogout}>
            Log out
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
