import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Grid,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import ArrowForwardOutlined from '@mui/icons-material/ArrowForwardOutlined';
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import ErrorOutlineOutlined from '@mui/icons-material/ErrorOutlineOutlined';
import ShieldOutlined from '@mui/icons-material/ShieldOutlined';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import PageHeader from '../../components/layout/PageHeader';
import { ReferenceKpis } from '../../components/layout/ReferenceManagement';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import AddCircleOutlined from '@mui/icons-material/AddCircleOutlined';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import ArticleOutlined from '@mui/icons-material/ArticleOutlined';
import DonutLargeOutlined from '@mui/icons-material/DonutLargeOutlined';
import TrendingUpOutlined from '@mui/icons-material/TrendingUpOutlined';
import { fetchPatients } from '../../api/patientsApi';
import { fetchClaims } from '../../api/claimsApi';
import { formatDate } from '../../utils/dates';
import { riskScoreColor, SEVERITY_META } from '../../utils/severity';

const STATUS_BADGE = {
  DRAFT: { label: 'Draft', color: '#64748B', background: '#F1F5F9' },
  CHECKED_CLEAN: { label: 'Checked clean', color: '#16A34A', background: '#F0FDF4' },
  CHECKED_FLAGGED: { label: 'Checked — issues', color: '#DC2626', background: '#FEF2F2' },
  SUBMITTED: { label: 'Submitted', color: '#2563EB', background: '#EFF6FF' },
  DENIED: { label: 'Denied', color: '#DC2626', background: '#FEF2F2' },
  APPROVED: { label: 'Approved', color: '#16A34A', background: '#F0FDF4' },
};

// Distinct shades so the donut stays legible even when CHECKED_CLEAN and
// APPROVED (or CHECKED_FLAGGED and DENIED) coexist in the data.
const STATUS_DONUT = {
  DRAFT: '#64748B',
  CHECKED_CLEAN: '#16A34A',
  CHECKED_FLAGGED: '#DC2626',
  SUBMITTED: '#2563EB',
  DENIED: '#991B1B',
  APPROVED: '#059669',
};

const SEVERITY_ORDER = { HIGH: 3, MEDIUM: 2, LOW: 1 };

const SUMMARY = [
  { key: 'total', label: 'Total Claims', accent: '#64748B', bg: 'rgba(100, 116, 139, 0.12)', icon: AssignmentOutlined },
  { key: 'clean', label: 'Clean Claims', accent: '#16A34A', bg: 'rgba(22, 163, 74, 0.12)', icon: CheckCircleOutlined },
  { key: 'flagged', label: 'Flagged Claims', accent: '#DC2626', bg: 'rgba(220, 38, 38, 0.12)', icon: ErrorOutlineOutlined },
  { key: 'draft', label: 'Draft Claims', accent: '#64748B', bg: 'rgba(100, 116, 139, 0.12)', icon: EditOutlined },
];

const TOOLTIP_BOX = {
  bgcolor: '#FFFFFF',
  border: '1px solid #E2E8F0',
  borderRadius: 1,
  boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
  px: 1.5,
  py: 1,
};

function StatusTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  const status = entry.payload?.status ?? entry.name;
  const meta = STATUS_BADGE[status] ?? { label: status, color: '#64748B' };
  return (
    <Box sx={TOOLTIP_BOX}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: meta.color }} />
        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{meta.label}</Typography>
      </Stack>
      <Typography data-tabular="true" sx={{ fontSize: 18, fontWeight: 700, mt: 0.25 }}>
        {entry.value} claim{entry.value === 1 ? '' : 's'}
      </Typography>
    </Box>
  );
}

function FlagTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const entry = payload[0].payload;
  return (
    <Box sx={TOOLTIP_BOX}>
      <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{entry.ruleName}</Typography>
      <Typography data-tabular="true" sx={{ fontSize: 18, fontWeight: 700, mt: 0.25 }}>
        {entry.count} ×
      </Typography>
    </Box>
  );
}

function StatCard({ label, value, icon: Icon, accent, bg }) {
  return (
    <Card
      sx={{
        p: 2.5,
        position: 'relative',
        transition: 'transform 200ms ease, box-shadow 200ms ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 10px 24px rgba(15, 23, 42, 0.10)',
        },
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          width: 40,
          height: 40,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: bg,
          color: accent,
        }}
      >
        <Icon sx={{ fontSize: 20 }} />
      </Box>
      <Typography data-tabular="true" sx={{ fontSize: 32, fontWeight: 700, lineHeight: 1.15 }}>
        {value}
      </Typography>
      <Typography sx={{ mt: 0.5, fontSize: 13.5, fontWeight: 600, color: 'text.secondary' }}>
        {label}
      </Typography>
    </Card>
  );
}

function RiskScoreCell({ score }) {
  if (score === null || score === undefined) {
    return <Typography sx={{ color: 'text.secondary', fontSize: 13.5 }}>—</Typography>;
  }
  const color = riskScoreColor(score);
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <Box
        sx={{
          width: 48,
          height: 5,
          borderRadius: 999,
          bgcolor: 'rgba(100, 116, 139, 0.15)',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            width: `${Math.min(score, 100)}%`,
            height: '100%',
            borderRadius: 999,
            bgcolor: color,
          }}
        />
      </Box>
      <Typography data-tabular="true" sx={{ fontSize: 13, fontWeight: 700, color, minWidth: 26 }}>
        {score}
      </Typography>
    </Stack>
  );
}

function DashboardSkeleton() {
  return (
    <Stack spacing={2.5}>
      <Grid container spacing={2.5}>
        {SUMMARY.map((item) => (
          <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={item.key}>
            <Card sx={{ p: 2.5 }}>
              <Skeleton variant="text" width="35%" height={40} />
              <Skeleton variant="text" width="50%" height={20} sx={{ mt: 1 }} />
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Skeleton variant="text" width={180} height={24} />
            <Skeleton variant="circular" width={200} height={200} sx={{ mx: 'auto', mt: 3 }} />
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Skeleton variant="text" width={200} height={24} />
            <Stack spacing={1.5} sx={{ mt: 3 }}>
              {[0, 1, 2, 3, 4].map((index) => (
                <Skeleton key={index} variant="rounded" width="100%" height={20} />
              ))}
            </Stack>
          </Card>
        </Grid>
      </Grid>

      <Card sx={{ p: { xs: 3, sm: 4 } }}>
        <Skeleton variant="text" width="40%" height={36} />
        <Skeleton variant="text" width="60%" height={18} sx={{ mt: 1 }} />
      </Card>

      <Card sx={{ overflow: 'hidden' }}>
        <Box sx={{ px: { xs: 2.5, sm: 3 }, pt: 2.5, pb: 2 }}>
          <Skeleton variant="text" width={160} height={24} />
        </Box>
        <Stack spacing={1.5} sx={{ px: { xs: 2.5, sm: 3 }, pb: 3 }}>
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} variant="rounded" width="100%" height={40} />
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [patientCount, setPatientCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let active = true;
    fetchClaims()
      .then((data) => {
        if (active) setClaims(data);
      })
      .catch((error) => {
        if (active) setLoadError(error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    fetchPatients()
      .then((list) => { if (alive) setPatientCount(list.length); })
      .catch(() => { /* Patient count unavailable: show dash, never invent values. */ });
    return () => { alive = false; };
  }, []);

  const trendData = useMemo(() => {
    const now = new Date();
    const counts = new Map();
    claims.forEach((claim) => {
      const d = new Date(claim.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const day = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      counts.set(day, (counts.get(day) ?? 0) + 1);
    });
    return Array.from({length:30}, (_, index) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (29-index));
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      return {day:d.toLocaleDateString('en-US',{month:'short',day:'numeric'}),count:counts.get(key)??0};
    });
  }, [claims]);

  const stats = useMemo(() => {
    const byStatus = {};
    const flagsByName = {};

    claims.forEach((claim) => {
      byStatus[claim.status] = (byStatus[claim.status] ?? 0) + 1;
      (claim.riskFlags ?? []).forEach((flag) => {
        const current = flagsByName[flag.ruleName];
        if (!current) {
          flagsByName[flag.ruleName] = {
            ruleName: flag.ruleName,
            count: 1,
            severity: flag.severity,
          };
        } else {
          current.count += 1;
          if (SEVERITY_ORDER[flag.severity] > SEVERITY_ORDER[current.severity]) {
            current.severity = flag.severity;
          }
        }
      });
    });

    const statusData = Object.entries(byStatus)
      .map(([status, value]) => ({ status, value }))
      .sort((a, b) => b.value - a.value);

    const flagData = Object.values(flagsByName)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map((entry) => ({
        ...entry,
        shortName: entry.ruleName.length > 32 ? `${entry.ruleName.slice(0, 31)}…` : entry.ruleName,
      }));

    return {
      total: claims.length,
      clean: byStatus.CHECKED_CLEAN ?? 0,
      flagged: byStatus.CHECKED_FLAGGED ?? 0,
      draft: byStatus.DRAFT ?? 0,
      statusData,
      flagData,
      recent: [...claims]
        .sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 10),
    };
  }, [claims]);

  const retryLoad = () => {
    setLoadError(null);
    setLoading(true);
    fetchClaims()
      .then(setClaims)
      .catch(setLoadError)
      .finally(() => setLoading(false));
  };

  const summaryValues = {
    total: stats.total,
    clean: stats.clean,
    flagged: stats.flagged,
    draft: stats.draft,
  };

  if (loading) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Overview of your clinic's claim activity" />
        <DashboardSkeleton />
      </>
    );
  }

  if (loadError) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Overview of your clinic's claim activity" />
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={retryLoad}>
              Retry
            </Button>
          }
        >
          Couldn't load your claims.
        </Alert>
      </>
    );
  }

  if (claims.length === 0) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Overview of your clinic's claim activity" />
        <Card
          sx={{
            p: { xs: 5, sm: 8 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'rgba(15, 118, 110, 0.1)',
              color: '#0F766E',
            }}
          >
            <AssignmentOutlined sx={{ fontSize: 34 }} />
          </Box>
          <Typography sx={{ mt: 3, fontSize: 20, fontWeight: 700 }}>No claims yet</Typography>
          <Typography sx={{ mt: 1, color: 'text.secondary', fontSize: 14.5, maxWidth: 460 }}>
            Claims will appear here once your billing staff starts creating them. Demo claims load
            only on a fresh database.
          </Typography>
        </Card>
      </>
    );
  }

  const statusCount = (key) => stats.statusData.find(s => s.status===key)?.value ?? 0;
  const cleanTotal = statusCount('CHECKED_CLEAN') + statusCount('APPROVED');
  const flaggedTotal = statusCount('CHECKED_FLAGGED') + statusCount('DENIED');
  const otherTotal = Math.max(0, stats.total-cleanTotal-flaggedTotal);
  const donutData = [
    {status:'Clean', value:cleanTotal,color:'#00a985'},
    {status:'Flagged', value:flaggedTotal,color:'#f26470'},
    {status:'Other', value:otherTotal,color:'#4e9df0'},
  ].filter(item=>item.value>0);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of claims, patients, and system activity." />
      <ReferenceKpis items={[
        {label:'Total Claims', value:stats.total,icon:AssignmentOutlined,tone:'aqua'},
        {label:'Clean Claims', value:cleanTotal,icon:CheckCircleOutlined,tone:'green'},
        {label:'Flagged Claims', value:flaggedTotal,icon:ErrorOutlineOutlined,tone:'red'},
        {label:'Total Patients', value:patientCount ?? '—',icon:PeopleOutlined,tone:'blue'},
      ]} />
      <Box className="cg-dashboard-grid" sx={{mb:1.75}}>
        <Card className="cg-dashboard-surface cg-dashboard-trend">
          <Stack direction="row" alignItems="center" spacing={1} sx={{mb:1.25}}>
            <TrendingUpOutlined sx={{color:'#008b80',fontSize:21}} />
            <Typography sx={{color:'#08293d',fontWeight:800,fontSize:14}}>Claims Trend (Last 30 Days)</Typography>
          </Stack>
          <Box sx={{height:230}}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{top:12,right:18,bottom:0,left:-25}}>
                <defs><linearGradient id="claimTrendFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00bcae" stopOpacity={.32}/><stop offset="100%" stopColor="#00bcae" stopOpacity={.03}/></linearGradient></defs>
                <CartesianGrid stroke="#dceef1" strokeDasharray="3 4" vertical={false}/>
                <XAxis dataKey="day" tick={{fontSize:10,fill:'#4c6b7b'}} tickLine={false} axisLine={false} minTickGap={22}/>
                <YAxis allowDecimals={false} tick={{fontSize:10,fill:'#4c6b7b'}} tickLine={false} axisLine={false}/>
                <Tooltip cursor={{stroke:'#0abcae',strokeDasharray:'4 4'}} />
                <Area type="monotone" dataKey="count" name="Claims" stroke="#00a994" strokeWidth={2.7} fill="url(#claimTrendFade)" activeDot={{r:4}}/>
              </AreaChart>
            </ResponsiveContainer>
          </Box>
        </Card>
        <Card className="cg-dashboard-surface cg-dashboard-donut">
          <Stack direction="row" alignItems="center" spacing={1} sx={{mb:.7}}>
            <DonutLargeOutlined sx={{color:'#008b80',fontSize:21}} />
            <Typography sx={{color:'#08293d',fontWeight:800,fontSize:14}}>Claim Risk Distribution</Typography>
          </Stack>
          <Box sx={{position:'relative',height:205}}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={donutData} dataKey="value" nameKey="status" innerRadius="59%" outerRadius="83%" paddingAngle={3} stroke="none">
                {donutData.map(d=><Cell key={d.status} fill={d.color}/>) }
              </Pie><Tooltip/></PieChart>
            </ResponsiveContainer>
            <Box sx={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',pointerEvents:'none',flexDirection:'column'}}>
              <Typography sx={{fontSize:27,fontWeight:850,lineHeight:1,color:'#092c3b'}}>{stats.total}</Typography>
              <Typography sx={{fontSize:10.5,color:'#526b79'}}>Claims</Typography>
            </Box>
          </Box>
          <Stack direction="row" justifyContent="center" gap={1.5} flexWrap="wrap">
            {[{label:'Clean',value:cleanTotal,color:'#00a985'},{label:'Flagged',value:flaggedTotal,color:'#f26470'},{label:'Other',value:otherTotal,color:'#4e9df0'}].map(d=>(
              <Stack key={d.label} direction="row" alignItems="center" spacing={.6}>
                <Box sx={{width:8,height:8,borderRadius:'50%',bgcolor:d.color}}/><Typography sx={{fontSize:11,color:'#31546a'}}>{d.label} <b>{d.value}</b></Typography>
              </Stack>
            ))}
          </Stack>
        </Card>
      </Box>
      <Box className="cg-dashboard-bottom">
        <Card sx={{overflow:'hidden'}}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{px:2.25,pt:1.9,pb:1}}>
            <Typography sx={{fontWeight:800,fontSize:14,color:'#092c3c'}}>Recent Claims</Typography>
            <Button component={RouterLink} to="/admin/claims" endIcon={<ArrowForwardOutlined/>} size="small">View All</Button>
          </Stack>
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow><TableCell>Claim ID</TableCell><TableCell>Patient</TableCell><TableCell>Insurer</TableCell><TableCell>Risk Score</TableCell><TableCell>Status</TableCell><TableCell>Date</TableCell></TableRow></TableHead>
              <TableBody>
                {stats.recent.slice(0,7).map(claim=>(
                  <TableRow key={claim.id} hover onClick={()=>navigate(`/admin/claims/${claim.id}`)} sx={{cursor:'pointer'}}>
                    <TableCell sx={{color:'#02796d',fontWeight:800}}>CLM-{claim.id}</TableCell>
                    <TableCell>{claim.patientName ?? '—'}</TableCell>
                    <TableCell>{claim.insurerName ?? '—'}</TableCell>
                    <TableCell><RiskScoreCell score={claim.riskScore}/></TableCell>
                    <TableCell><Chip size="small" label={STATUS_BADGE[claim.status]?.label ?? claim.status} sx={{bgcolor:STATUS_BADGE[claim.status]?.background ?? '#eef2f6',color:STATUS_BADGE[claim.status]?.color ?? '#546473',fontWeight:750}}/></TableCell>
                    <TableCell sx={{whiteSpace:'nowrap'}}>{formatDate(claim.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
        <Card className="cg-dashboard-surface">
          <Stack direction="row" alignItems="center" spacing={1} sx={{mb:1.5}}>
            <ShieldOutlined sx={{color:'#008b80',fontSize:20}}/>
            <Typography sx={{color:'#092c3c',fontSize:14,fontWeight:800}}>Quick Actions</Typography>
          </Stack>
          <Box className="cg-reference-actions">
            {[
              {label:'View Claims',to:'/admin/claims',icon:AssignmentOutlined},
              {label:'Patients',to:'/admin/patients',icon:PeopleOutlined},
              {label:'Rule Configuration',to:'/admin/rules',icon:SettingsOutlined},
              {label:'Procedure Codes',to:'/admin/codes',icon:ArticleOutlined},
            ].map(item=><Button key={item.label} className="cg-reference-action" component={RouterLink} to={item.to} startIcon={<item.icon/>}>{item.label}</Button>)}
          </Box>
          <Stack direction="row" alignItems="center" spacing={1} sx={{mt:2.5,mb:.75}}>
            <ErrorOutlineOutlined sx={{color:'#da5964',fontSize:20}}/>
            <Typography sx={{fontWeight:800,fontSize:13,color:'#092c3c'}}>Common Risk Flags</Typography>
          </Stack>
          {stats.flagData.length===0 ? (
            <Typography sx={{fontSize:12,color:'#527081'}}>No risk flags recorded yet.</Typography>
          ) : stats.flagData.slice(0,5).map(flag=>(
            <Stack key={flag.ruleName} direction="row" justifyContent="space-between" gap={1} sx={{py:.65,borderBottom:'1px solid #e7f1f3'}}>
              <Typography sx={{fontSize:11.5,color:'#335263'}}>{flag.shortName}</Typography>
              <Typography sx={{fontWeight:800,color:'#d65f68',fontSize:11.5}}>{flag.count}</Typography>
            </Stack>
          ))}
        </Card>
      </Box>
    </>
  );
}
