import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Drawer,
  IconButton,
  InputAdornment,
  MenuItem,
  Skeleton,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddCircleOutlined from '@mui/icons-material/AddCircleOutlined';
import CloseOutlined from '@mui/icons-material/CloseOutlined';
import DeleteOutlineOutlined from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import PersonOutlineOutlined from '@mui/icons-material/PersonOutlineOutlined';
import SearchOffOutlined from '@mui/icons-material/SearchOffOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import PageHeader from '../../components/layout/PageHeader';
import { ReferenceKpis } from '../../components/layout/ReferenceManagement';
import AssessmentOutlined from '@mui/icons-material/AssessmentOutlined';
import FilterAltOutlined from '@mui/icons-material/FilterAltOutlined';
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined';
import RestartAltOutlined from '@mui/icons-material/RestartAltOutlined';
import VerifiedOutlined from '@mui/icons-material/VerifiedOutlined';
import ReportProblemOutlined from '@mui/icons-material/ReportProblemOutlined';
import ArticleOutlined from '@mui/icons-material/ArticleOutlined';

import { useAuth } from '../../context/AuthContext';
import { createPatient, deletePatient, fetchPatients, updatePatient } from '../../api/patientsApi';
import { extractRequestError } from '../../utils/requestErrors';
import { formatDate } from '../../utils/dates';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: '',
  contactInfo: '',
};

const GENDER_OPTIONS = [
  { value: '', label: 'Not specified' },
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Other', label: 'Other' },
];

function validate(values) {
  const errors = {};
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();

  if (!firstName) {
    errors.firstName = 'First name is required';
  } else if (firstName.length > 100) {
    errors.firstName = 'First name must be 100 characters or fewer';
  }

  if (!lastName) {
    errors.lastName = 'Last name is required';
  } else if (lastName.length > 100) {
    errors.lastName = 'Last name must be 100 characters or fewer';
  }

  if (values.contactInfo.trim().length > 150) {
    errors.contactInfo = 'Contact info must be 150 characters or fewer';
  }

  return errors;
}

function patientName(patient) {
  return `${patient.firstName} ${patient.lastName}`;
}

function patientInitials(patient) {
  const first = patient.firstName?.[0] ?? '';
  const last = patient.lastName?.[0] ?? '';
  return `${first}${last}`.toUpperCase() || '?';
}

function patientAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(`${String(dateOfBirth).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  if (now.getMonth() < dob.getMonth() ||
      (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) years -= 1;
  return years >= 0 ? years : null;
}

function toPayload(values) {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    dateOfBirth: values.dateOfBirth || null,
    gender: values.gender || null,
    contactInfo: values.contactInfo.trim() || null,
  };
}

function TableSkeleton() {
  return (
    <Table>
      <TableBody>
        {Array.from({ length: 5 }).map((_, index) => (
          <TableRow key={index}>
            <TableCell sx={{ pl: 3 }}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Skeleton variant="circular" width={36} height={36} />
                <Skeleton width={140} height={20} />
              </Stack>
            </TableCell>
            <TableCell>
              <Skeleton width={90} height={20} />
            </TableCell>
            <TableCell>
              <Skeleton width={70} height={20} />
            </TableCell>
            <TableCell>
              <Skeleton width={120} height={20} />
            </TableCell>
            <TableCell sx={{ pr: 3 }}>
              <Skeleton width={80} height={32} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function EmptyState({ title, subtitle, actionLabel, onAction }) {
  return (
    <Card
      sx={{
        p: { xs: 5, sm: 7 },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'rgba(15, 118, 110, 0.1)',
          color: '#0F766E',
        }}
      >
        <PersonOutlineOutlined sx={{ fontSize: 30 }} />
      </Box>
      <Typography sx={{ mt: 2.5, fontSize: 17, fontWeight: 700 }}>{title}</Typography>
      <Typography sx={{ mt: 0.75, color: 'text.secondary', fontSize: 14, maxWidth: 420 }}>
        {subtitle}
      </Typography>
      {onAction && (
        <Button
          variant="contained"
          startIcon={<AddCircleOutlined />}
          onClick={onAction}
          sx={{ mt: 3 }}
        >
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}

export default function PatientManagementPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'DOCTOR';
  const canDelete = user?.role === 'ADMIN';

  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [ageFilter, setAgeFilter] = useState('ALL');
  const [contactFilter, setContactFilter] = useState('ALL');
  const [page, setPage] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [snackbar, setSnackbar] = useState({ open: false, message: '', tone: 'success' });

  const loadPatients = () =>
    fetchPatients()
      .then(setPatients)
      .catch(setLoadError)
      .finally(() => setLoading(false));

  useEffect(() => {
    let active = true;
    fetchPatients()
      .then((data) => {
        if (active) setPatients(data);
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

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase();
    return patients.filter((patient) => {
      const fullName = patientName(patient).toLowerCase();
      const contact = (patient.contactInfo ?? '').toLowerCase();
      const id = `PT-${String(patient.id).padStart(4, '0')}`.toLowerCase();
      const matchesQuery = !query || fullName.includes(query) || contact.includes(query) || id.includes(query);
      const matchesGender = genderFilter === 'ALL' ||
        (genderFilter === 'OTHER' ? !['MALE','FEMALE'].includes(String(patient.gender ?? '').toUpperCase()) : String(patient.gender ?? '').toUpperCase() === genderFilter);
      const age = patientAge(patient.dateOfBirth);
      const matchesAge = ageFilter === 'ALL' ||
        (ageFilter === 'UNDER18' ? age !== null && age < 18 :
          ageFilter === '18TO39' ? age !== null && age >= 18 && age <= 39 :
            ageFilter === '40PLUS' ? age !== null && age >= 40 : age === null);
      const matchesContact = contactFilter === 'ALL' || (contactFilter === 'WITH' ? Boolean(contact) : !contact);
      return matchesQuery && matchesGender && matchesAge && matchesContact;
    });
  }, [patients, search, genderFilter, ageFilter, contactFilter]);
  useEffect(() => { setPage(0); }, [search, genderFilter, ageFilter, contactFilter]);
  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(filteredPatients.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visiblePatients = filteredPatients.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const clearFilters = () => { setSearch(''); setGenderFilter('ALL'); setAgeFilter('ALL'); setContactFilter('ALL'); };
  const exportPatients = () => {
    const csvCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const rows = [['Patient ID','Patient Name','Gender','Age','Contact','Date of Birth'],
      ...filteredPatients.map(p => [`PT-${String(p.id).padStart(4,'0')}`,patientName(p),p.gender ?? '',patientAge(p.dateOfBirth) ?? '',p.contactInfo ?? '',p.dateOfBirth ?? ''])];
    const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = 'claimguard-patients.csv';
    link.click(); URL.revokeObjectURL(url);
  };

  const validationErrors = useMemo(() => validate(form), [form]);
  const canSubmit = !submitting && Object.keys(validationErrors).length === 0;

  const initialForm = editingPatient
    ? {
        firstName: editingPatient.firstName ?? '',
        lastName: editingPatient.lastName ?? '',
        dateOfBirth: editingPatient.dateOfBirth ?? '',
        gender: editingPatient.gender ?? '',
        contactInfo: editingPatient.contactInfo ?? '',
      }
    : EMPTY_FORM;

  const dirty = Object.keys(initialForm).some((key) => form[key] !== initialForm[key]);

  const showSnackbar = (message, tone = 'success') => setSnackbar({ open: true, message, tone });
  const closeSnackbar = () => setSnackbar((prev) => ({ ...prev, open: false }));

  const retryLoad = () => {
    setLoadError(null);
    setLoading(true);
    loadPatients();
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingPatient(null);
    setForm(EMPTY_FORM);
    setTouched({});
    setFormError(null);
    setDiscardOpen(false);
  };

  const openCreateDrawer = () => {
    setEditingPatient(null);
    setForm(EMPTY_FORM);
    setTouched({});
    setFormError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (patient) => {
    setEditingPatient(patient);
    setForm({
      firstName: patient.firstName ?? '',
      lastName: patient.lastName ?? '',
      dateOfBirth: patient.dateOfBirth ?? '',
      gender: patient.gender ?? '',
      contactInfo: patient.contactInfo ?? '',
    });
    setTouched({});
    setFormError(null);
    setDrawerOpen(true);
  };

  const requestCloseDrawer = () => {
    if (dirty) {
      setDiscardOpen(true);
      return;
    }
    closeDrawer();
  };

  const handleFieldChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setFormError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setTouched({
      firstName: true,
      lastName: true,
      contactInfo: true,
    });

    const errors = validate(form);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    const payload = toPayload(form);

    try {
      if (editingPatient) {
        const updated = await updatePatient(editingPatient.id, payload);
        setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        showSnackbar('Patient updated successfully');
      } else {
        const created = await createPatient(payload);
        setPatients((prev) => [...prev, created].sort((a, b) => patientName(a).localeCompare(patientName(b))));
        showSnackbar('Patient added successfully');
      }
      closeDrawer();
    } catch (error) {
      setFormError(extractRequestError(error, 'Could not save patient — please try again'));
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePatient(deleteTarget.id);
      setPatients((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showSnackbar('Patient removed');
      setDeleteTarget(null);
    } catch (error) {
      showSnackbar(extractRequestError(error, 'Could not delete patient'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const fieldError = (field) => (touched[field] ? validationErrors[field] : undefined);

  const subtitle =
    user?.role === 'DOCTOR'
      ? 'View and register patients for your clinic'
      : 'Manage patient records for your clinic';

  return (
    <>
      <Box className="cg-patients-page">
        <PageHeader
          title={user?.role === 'ADMIN' ? 'Patients Management' : 'Patients'}
          subtitle={user?.role === 'ADMIN' ? 'View, add, edit, and manage patient records in the system.' : subtitle}
        />
        <ReferenceKpis items={[
          { label: 'Total Patients', value: loading ? '—' : patients.length, icon: AssessmentOutlined, tone: 'aqua', helper: 'Patient records' },
          { label: 'Male Patients', value: loading ? '—' : patients.filter(p => String(p.gender ?? '').toUpperCase() === 'MALE').length, icon: VerifiedOutlined, tone: 'green', helper: 'Based on recorded gender' },
          { label: 'Female Patients', value: loading ? '—' : patients.filter(p => String(p.gender ?? '').toUpperCase() === 'FEMALE').length, icon: ReportProblemOutlined, tone: 'red', helper: 'Based on recorded gender' },
          { label: 'Other / Unspecified', value: loading ? '—' : patients.filter(p => !['MALE','FEMALE'].includes(String(p.gender ?? '').toUpperCase())).length, icon: ArticleOutlined, tone: 'blue', helper: 'No gender classification' },
        ]}/>

        <Card className="cg-patients-filters">
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
            <FilterAltOutlined sx={{ color: '#007e87', fontSize: 22 }}/>
            <Typography sx={{ fontWeight: 850, color: '#092b41', fontSize: 16 }}>Filter Patients</Typography>
          </Stack>
          <Box className="cg-patients-filter-grid">
            <TextField select label="Gender" value={genderFilter} onChange={e => setGenderFilter(e.target.value)}>
              <MenuItem value="ALL">All Genders</MenuItem>
              <MenuItem value="MALE">Male</MenuItem>
              <MenuItem value="FEMALE">Female</MenuItem>
              <MenuItem value="OTHER">Other / Unspecified</MenuItem>
            </TextField>
            <TextField select label="Age Group" value={ageFilter} onChange={e => setAgeFilter(e.target.value)}>
              <MenuItem value="ALL">All Age Groups</MenuItem>
              <MenuItem value="UNDER18">Under 18</MenuItem>
              <MenuItem value="18TO39">18–39 years</MenuItem>
              <MenuItem value="40PLUS">40 years and above</MenuItem>
              <MenuItem value="UNKNOWN">Unknown age</MenuItem>
            </TextField>
            <TextField select label="Contact" value={contactFilter} onChange={e => setContactFilter(e.target.value)}>
              <MenuItem value="ALL">All Records</MenuItem>
              <MenuItem value="WITH">With contact info</MenuItem>
              <MenuItem value="WITHOUT">Missing contact info</MenuItem>
            </TextField>
            <Button startIcon={<RestartAltOutlined />} variant="text" onClick={clearFilters}>Clear Filters</Button>
            {canManage && <Button variant="contained" startIcon={<AddCircleOutlined />} onClick={openCreateDrawer}>Add Patient</Button>}
          </Box>
        </Card>

        {loading && <Card className="cg-patients-records"><TableSkeleton /></Card>}
        {!loading && loadError && <Alert severity="error" action={<Button size="small" color="inherit" onClick={retryLoad}>Retry</Button>}>Couldn't load patients.</Alert>}
        {!loading && !loadError && patients.length === 0 && <EmptyState title="No patients yet"
          subtitle={canManage ? 'Add your first patient so your team can create claims.' : 'Patients will appear after they are registered.'}
          actionLabel={canManage ? 'Add Patient' : undefined} onAction={canManage ? openCreateDrawer : undefined} />}

        {!loading && !loadError && patients.length > 0 && (
          <Card className="cg-patients-records">
            <Box className="cg-patients-records-header">
              <Stack direction="row" spacing={1} alignItems="center">
                <ArticleOutlined sx={{ color: '#009f91' }}/>
                <Typography sx={{ fontSize: 17, color: '#082c45', fontWeight: 850 }}>
                  Patients List <Box component="span" sx={{ color: '#173e7a' }}>({filteredPatients.length.toLocaleString()})</Box>
                </Typography>
              </Stack>
              <Box sx={{ flex: 1 }}/>
              <TextField placeholder="Search by Patient ID, Name, or Mobile..." value={search}
                onChange={e => setSearch(e.target.value)} className="cg-patients-table-search"
                InputProps={{ startAdornment: <InputAdornment position="start"><SearchOutlined sx={{ fontSize: 19, color: '#173b68' }}/></InputAdornment> }}/>
              <Button startIcon={<FileDownloadOutlined />} variant="outlined" onClick={exportPatients}>Export</Button>
            </Box>
            {filteredPatients.length === 0 ? (
              <Box sx={{ p: 5, textAlign: 'center' }}>
                <SearchOffOutlined sx={{ fontSize: 40, color: '#8cb1ba' }}/>
                <Typography sx={{ fontWeight: 700, mt: 1 }}>No patients match your filters</Typography>
                <Button onClick={clearFilters} sx={{ mt: 1 }}>Clear Filters</Button>
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead><TableRow>
                    <TableCell>Patient ID</TableCell>
                    <TableCell>Patient Name</TableCell>
                    <TableCell>Gender</TableCell>
                    <TableCell>Age</TableCell>
                    <TableCell>Contact Number</TableCell>
                    <TableCell>Date of Birth</TableCell>
                    {canManage && <TableCell align="right">Actions</TableCell>}
                  </TableRow></TableHead>
                  <TableBody>
                    {visiblePatients.map(patient => (
                      <TableRow key={patient.id} hover>
                        <TableCell sx={{ color: '#008c80', fontWeight: 850, textDecoration: 'underline' }}>PT-{String(patient.id).padStart(4, '0')}</TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Avatar sx={{ width: 25, height: 25, fontSize: 10.5, color: '#076b76', bgcolor: '#dbf9f3' }}>{patientInitials(patient)}</Avatar>
                            <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{patientName(patient)}</Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>{patient.gender || '—'}</TableCell>
                        <TableCell>{patientAge(patient.dateOfBirth) ?? '—'}</TableCell>
                        <TableCell>{patient.contactInfo || '—'}</TableCell>
                        <TableCell>{formatDate(patient.dateOfBirth)}</TableCell>
                        {canManage && (
                          <TableCell align="right">
                            <IconButton size="small" aria-label={`Edit ${patientName(patient)}`} onClick={() => openEditDrawer(patient)}><EditOutlined fontSize="small"/></IconButton>
                            {canDelete && <IconButton color="error" size="small" aria-label={`Delete ${patientName(patient)}`} onClick={() => setDeleteTarget(patient)}><DeleteOutlineOutlined fontSize="small"/></IconButton>}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            <Box className="cg-patients-pagination">
              <Typography sx={{ fontSize: 12, color: '#173b6b', fontWeight: 700 }}>
                {filteredPatients.length === 0 ? 'No matching patients' : `Showing ${currentPage * pageSize + 1}–${Math.min((currentPage + 1) * pageSize, filteredPatients.length)} of ${filteredPatients.length} patients`}
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Button size="small" variant="outlined" disabled={currentPage === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>Previous</Button>
                <Typography sx={{ fontWeight: 800, color: '#008c81', fontSize: 13 }}>Page {currentPage + 1} of {pageCount}</Typography>
                <Button size="small" variant="outlined" disabled={currentPage >= pageCount - 1} onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))}>Next</Button>
              </Stack>
            </Box>
          </Card>
        )}
      </Box>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={requestCloseDrawer}
        PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, p: 0 } }}
      >
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
        >
          <Box
            sx={{
              px: 3,
              py: 2.5,
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Typography sx={{ fontSize: 18, fontWeight: 700 }}>
              {editingPatient ? 'Edit Patient' : 'Add Patient'}
            </Typography>
            <IconButton onClick={requestCloseDrawer} aria-label="Close">
              <CloseOutlined />
            </IconButton>
          </Box>

          <Stack spacing={2.5} sx={{ p: 3, flex: 1, overflowY: 'auto' }}>
            {formError && <Alert severity="error">{formError}</Alert>}

            <TextField
              label="First name"
              required
              fullWidth
              value={form.firstName}
              onChange={handleFieldChange('firstName')}
              onBlur={() => setTouched((prev) => ({ ...prev, firstName: true }))}
              error={Boolean(fieldError('firstName'))}
              helperText={fieldError('firstName')}
            />

            <TextField
              label="Last name"
              required
              fullWidth
              value={form.lastName}
              onChange={handleFieldChange('lastName')}
              onBlur={() => setTouched((prev) => ({ ...prev, lastName: true }))}
              error={Boolean(fieldError('lastName'))}
              helperText={fieldError('lastName')}
            />

            <TextField
              label="Date of birth"
              type="date"
              fullWidth
              value={form.dateOfBirth}
              onChange={handleFieldChange('dateOfBirth')}
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              select
              label="Gender"
              fullWidth
              value={form.gender}
              onChange={handleFieldChange('gender')}
            >
              {GENDER_OPTIONS.map((option) => (
                <MenuItem key={option.value || 'none'} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Contact info"
              fullWidth
              placeholder="Phone or email"
              value={form.contactInfo}
              onChange={handleFieldChange('contactInfo')}
              onBlur={() => setTouched((prev) => ({ ...prev, contactInfo: true }))}
              error={Boolean(fieldError('contactInfo'))}
              helperText={fieldError('contactInfo')}
            />
          </Stack>

          <Box
            sx={{
              px: 3,
              py: 2.5,
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              gap: 1.5,
              justifyContent: 'flex-end',
            }}
          >
            <Button variant="outlined" onClick={requestCloseDrawer} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={!canSubmit}>
              {submitting ? 'Saving…' : editingPatient ? 'Save Changes' : 'Add Patient'}
            </Button>
          </Box>
        </Box>
      </Drawer>

      <Dialog open={discardOpen} onClose={() => setDiscardOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: 18, fontWeight: 700 }}>Discard changes?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontSize: 14 }}>
            You have unsaved patient details. Closing will lose your changes.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={() => setDiscardOpen(false)}>
            Keep editing
          </Button>
          <Button variant="contained" color="error" onClick={closeDrawer}>
            Discard
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: 18, fontWeight: 700 }}>Remove patient?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontSize: 14 }}>
            {deleteTarget
              ? `Remove ${patientName(deleteTarget)} from your clinic? This cannot be undone. Patients with existing claims cannot be deleted.`
              : ''}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={confirmDelete} disabled={deleting}>
            {deleting ? 'Removing…' : 'Remove'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={closeSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={closeSnackbar} severity={snackbar.tone} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
