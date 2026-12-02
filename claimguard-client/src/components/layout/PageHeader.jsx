import { Box, Typography } from '@mui/material';
import HealthAndSafetyOutlined from '@mui/icons-material/HealthAndSafetyOutlined';

/** Approved seven-screen ClaimGuard reference: shared title, subtitle and hospital motif. */
export default function PageHeader({ title, subtitle, action }) {
  return (
    <Box className="cg-reference-header" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2.25, flexWrap: 'wrap' }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.1, minWidth: 0 }}>
        <HealthAndSafetyOutlined sx={{ color: '#008f7b', fontSize: 25, mt: 0.2, flexShrink: 0 }} />
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h1" sx={{ color: '#0a2337', fontWeight: 850, fontSize: { xs: 23, md: 28 }, lineHeight: 1.16, letterSpacing: '-.035em' }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography sx={{ mt: 0.45, color: '#245470', fontSize: 12.5, fontWeight: 600, maxWidth: 660 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
      {action && <Box sx={{ flexShrink: 0, position: 'relative', zIndex: 1 }}>{action}</Box>}
    </Box>
  );
}
