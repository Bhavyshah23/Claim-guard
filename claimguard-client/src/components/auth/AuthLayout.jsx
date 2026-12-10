import { useEffect, useRef, useState } from 'react';
import { Box, Button, Dialog, IconButton, Stack, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { CheckCircle, Close, HealthAndSafety } from '@mui/icons-material';
import '../layout/fullSiteApproved.css';

const VALUE_POINTS = [
  {
    title: 'Data-driven rules engine',
    description: 'Claims are screened against clinical and billing rules automatically.',
  },
  {
    title: 'Built for small clinics',
    description: 'No enterprise bloat — set up in minutes and get to work.',
  },
  {
    title: 'Reduce denials before submission',
    description: 'Catch errors while they are still easy to fix.',
  },
];

export default function AuthLayout({ children, sideLabel = 'Login' }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
  const [formOpen, setFormOpen] = useState(false);
  const wasPhone = useRef(phone);

  useEffect(() => {
    if (!wasPhone.current && phone) {
      setFormOpen(true);
    }
    wasPhone.current = phone;
  }, [phone]);

  const formCard = (
    <Box sx={{ width: '100%', maxWidth: 460, p: { xs: 3, sm: 4 }, bgcolor: 'rgba(255,255,255,.96)', border: '1px solid rgba(173,222,232,.7)', borderRadius: 4, boxShadow: '0 16px 38px rgba(14,89,110,.12)', position: 'relative' }}>
      {phone && (
        <IconButton
          aria-label="Close"
          onClick={() => setFormOpen(false)}
          sx={{ position: 'absolute', top: 8, right: 8 }}
        >
          <Close />
        </IconButton>
      )}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'center', display: { xs: 'flex', md: 'none' }, mb: 4, pr: 4 }}
      >
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'primary.main',
            color: '#FFFFFF',
          }}
        >
          <HealthAndSafety sx={{ fontSize: 20 }} />
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          ClaimGuard
        </Typography>
      </Stack>
      {children}
    </Box>
  );

  return (
    <Box className="cg-auth-screen" sx={{ minHeight: '100vh', display: 'flex', backgroundColor: '#e8f7fc' }}>
      <Box
        className="cg-auth-brand"
        sx={{
          flex: { xs: '1 1 auto', md: '1 1 50%' },
          width: { xs: '100%', md: 'auto' },
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'auto',
          bgcolor: '#00383E',
          backgroundImage: 'radial-gradient(ellipse at 20% 100%, rgba(17,207,190,.43), transparent 46%),linear-gradient(155deg,#002f38,#00464a 65%,#007c76)',
          color: '#FFFFFF',
          p: { xs: 3, md: 6, lg: 8 },
          pr: { xs: 7, md: 6, lg: 8 },
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'rgba(255, 255, 255, 0.12)',
            }}
          >
            <HealthAndSafety sx={{ fontSize: 22 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#FFFFFF' }}>
            ClaimGuard
          </Typography>
        </Stack>

        <Box sx={{ maxWidth: 440 }}>
          <Typography variant="h3" sx={{ fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.025em', fontSize: { xs: '1.75rem', md: '2.5rem' } }}>
            Catch claim errors before they cost you.
          </Typography>
          <Typography sx={{ mt: 2, color: 'rgba(255, 255, 255, 0.85)', fontSize: 15 }}>
            ClaimGuard pre-screens insurance claims before submission, so your clinic
            catches rule violations while they are still easy to fix.
          </Typography>

          <Stack spacing={3} sx={{ mt: 5 }}>
            {VALUE_POINTS.map((point) => (
              <Stack key={point.title} direction="row" spacing={2}>
                <CheckCircle sx={{ color: '#FFFFFF', mt: 0.25, flexShrink: 0 }} />
                <Box>
                  <Typography sx={{ color: '#FFFFFF', fontWeight: 600, fontSize: 15 }}>
                    {point.title}
                  </Typography>
                  <Typography sx={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: 14, mt: 0.25 }}>
                    {point.description}
                  </Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
        </Box>

        <Typography sx={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: 13 }}>
          Clinical-grade software for patient data you can trust.
        </Typography>
      </Box>

      {phone ? (
        <>
          <Button
            variant="contained"
            onClick={() => setFormOpen(true)}
            sx={{
              position: 'fixed',
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 2,
              writingMode: 'vertical-rl',
              borderRadius: '14px 0 0 14px',
              minWidth: 0,
              px: 1.25,
              py: 2.75,
              fontWeight: 800,
              letterSpacing: '0.04em',
            }}
          >
            {sideLabel}
          </Button>
          <Dialog
            open={formOpen}
            onClose={() => setFormOpen(false)}
            keepMounted
            fullWidth
            maxWidth="sm"
            slotProps={{
              paper: {
                sx: {
                  m: 1.5,
                  width: 'calc(100% - 24px)',
                  maxHeight: 'calc(100% - 24px)',
                  borderRadius: '18px',
                  bgcolor: 'transparent',
                  boxShadow: 'none',
                },
              },
            }}
          >
            {formCard}
          </Dialog>
        </>
      ) : (
        <Box
          className="cg-auth-form-panel"
          sx={{
            flex: '1 1 50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundImage: "url('/assets/hospital-accent.svg'),radial-gradient(ellipse at 80% 10%, rgba(91,219,213,.26), transparent 45%),linear-gradient(145deg,#f4fbff,#ddf4fc 60%,#e2faf7)",
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 2% top 4%,center,center',
            backgroundSize: '400px auto,cover,cover',
            p: { sm: 5 },
          }}
        >
          {formCard}
        </Box>
      )}
    </Box>
  );
}
