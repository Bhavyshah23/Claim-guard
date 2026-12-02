import { Box, Button, Card, Stack, Typography } from '@mui/material';
import ArrowForwardOutlined from '@mui/icons-material/ArrowForwardOutlined';
import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined';
import DonutLargeOutlined from '@mui/icons-material/DonutLargeOutlined';
import { Link as RouterLink } from 'react-router-dom';

const accents = {
  aqua: ['#008f87', '#e1faf7'],
  green: ['#16984f', '#e8fbf0'],
  red: ['#dc4652', '#fff0f0'],
  blue: ['#2566d6', '#e8f3ff'],
};

export function ReferenceKpis({ items }) {
  return (
    <Box className="cg-reference-kpis" aria-label="Live summary metrics">
      {items.map((item, index) => {
        const [accent, bg] = accents[item.tone] ?? accents.aqua;
        const Icon = item.icon;
        return (
          <Card className="cg-reference-stat" key={`${item.label}-${index}`} sx={{ background: `linear-gradient(115deg,#fff 12%,${bg}) !important`, '--stat-accent': accent }}>
            {Icon && <Box className="cg-reference-stat-icon"><Icon sx={{ fontSize: 22 }}/></Box>}
            <Box className="cg-reference-stat-text">
              <Typography sx={{fontSize: 11, color: '#26506b', fontWeight: 750, lineHeight: 1.2}}>{item.label}</Typography>
              <Typography sx={{fontSize: {xs: 23, md: 29}, color: '#0a2238', fontWeight: 850, lineHeight: 1.1, letterSpacing: '-.04em', fontVariantNumeric: 'tabular-nums'}}>{item.value ?? '—'}</Typography>
              {item.helper && <Typography sx={{fontSize: 10.5, color: accent, fontWeight: 700, mt: .2}}>{item.helper}</Typography>}
            </Box>
          </Card>
        );
      })}
    </Box>
  );
}

export function ReferenceRail({ title = 'Overview', items = [], actions = [], total }) {
  const goodItems = items.filter((item) => Number(item.value) > 0);
  const sum = goodItems.reduce((n, item) => n + Number(item.value), 0);
  let offset = 0;
  const stops = goodItems.map((item) => {
    const start = offset;
    offset += (Number(item.value) / sum) * 100;
    return `${item.color} ${start}% ${offset}%`;
  });
  const gradient = stops.length ? `conic-gradient(${stops.join(', ')})` : 'conic-gradient(#ccece9 0 100%)';
  return (
    <Box component="aside" className="cg-reference-rail" aria-label={`${title} and quick actions`}>
      <Card className="cg-reference-rail-card">
        <Stack direction="row" spacing={1} alignItems="center" sx={{mb: 1.5}}>
          <DonutLargeOutlined sx={{color:'#008f7b',fontSize:19}}/>
          <Typography sx={{fontWeight:800,fontSize:14,color:'#0a2838'}}>{title}</Typography>
        </Stack>
        <Box className="cg-reference-overview">
          <Box className="cg-reference-donut" sx={{background:gradient}}>
            <Box className="cg-reference-donut-hole">
              <Typography sx={{fontSize:22,fontWeight:850,lineHeight:1,color:'#09283a'}}>{total ?? sum}</Typography>
              <Typography sx={{fontSize:10,color:'#396375'}}>Total</Typography>
            </Box>
          </Box>
          <Stack spacing={1} sx={{minWidth:0,flex:1}}>
            {items.map((item,index) => (
              <Box key={`${item.label}-${index}`} sx={{display:'flex',alignItems:'center',gap:.65,minWidth:0}}>
                <Box sx={{height:8,width:8,borderRadius:'50%',bgcolor:item.color,flexShrink:0}}/>
                <Typography sx={{color:'#29465a',fontSize:11,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1}}>{item.label}</Typography>
                <Typography sx={{fontSize:11,fontWeight:750,fontVariantNumeric:'tabular-nums'}}>{item.value}</Typography>
              </Box>
            ))}
          </Stack>
        </Box>
      </Card>
      <Card className="cg-reference-rail-card">
        <Stack direction="row" spacing={1} alignItems="center" sx={{mb:1.3}}>
          <AutoAwesomeOutlined sx={{color:'#008f7b',fontSize:19}}/>
          <Typography sx={{fontWeight:800,fontSize:14,color:'#0a2838'}}>Quick Actions</Typography>
        </Stack>
        <Box className="cg-reference-actions">
          {actions.map((action,index) => {
            const Icon = action.icon ?? ArrowForwardOutlined;
            return (
              <Button key={`${action.label}-${index}`} {...(action.to ? {component:RouterLink,to:action.to} : {onClick:action.onClick})} className="cg-reference-action" startIcon={<Icon fontSize="small"/>}>
                {action.label}
              </Button>
            );
          })}
          {actions.length === 0 && <Typography sx={{fontSize:12,color:'#5a7585'}}>Use the page controls to manage records.</Typography>}
        </Box>
      </Card>
    </Box>
  );
}
