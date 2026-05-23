import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
const MEDIA_BASE = process.env.REACT_APP_MEDIA_URL || 'http://localhost:8000';

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh/`, { refresh });
          localStorage.setItem('access_token', data.access);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(err);
  }
);

// Prepend MEDIA_BASE to relative media paths (photos, images, etc.)
export const mediaUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${MEDIA_BASE}${path}`;
};

export const authAPI = {
  login:  (creds)    => api.post('/auth/login/', creds),
  logout: (refresh)  => api.post('/auth/logout/', { refresh }),
  me:     ()         => api.get('/auth/me/'),
};

export const studentsAPI = {
  list:   (params)   => api.get('/students/', { params }),
  get:    (id)       => api.get(`/students/${id}/`),
  create: (data)     => api.post('/students/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/students/${id}/`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id)       => api.delete(`/students/${id}/`),
  idcard: (id)       => api.get(`/students/${id}/idcard/`, { responseType: 'blob' }),
};

export const coachesAPI = {
  list:       (params)       => api.get('/coaches/', { params }),
  get:        (id)           => api.get(`/coaches/${id}/`),
  create:     (data)         => api.post('/coaches/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:     (id, data)     => api.put(`/coaches/${id}/`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete:     (id)           => api.delete(`/coaches/${id}/`),
  salary:     (id)           => api.get(`/coaches/${id}/salary/`),
  paySalary:  (id, data)     => api.post(`/coaches/${id}/salary/pay/`, data),
  salarySlip: (id, month)    => api.get(`/coaches/${id}/salary/${month}/slip/`, { responseType: 'blob' }),
};

export const feesAPI = {
  // Fee calculation & payment flow
  calculate:     (studentId, month) => api.get('/fees/calculate/', { params: { student_id: studentId, month } }),
  initiate:      (data)             => api.post('/fees/initiate/', data),
  confirm:       (paymentId, data)  => api.post(`/fees/confirm/${paymentId}/`, data),

  // Payment records
  payments:      (params)  => api.get('/fees/payments/', { params }),
  paymentDetail: (id)      => api.get(`/fees/payments/${id}/`),
  slip:          (id)      => api.get(`/fees/payments/${id}/slip/`, { responseType: 'blob' }),
  pending:       (params)  => api.get('/fees/pending/', { params }),
  summary:       (params)  => api.get('/fees/summary/', { params }),
  adminList:     (params)  => api.get('/fees/payments/', { params }),
};

export const invoicesAPI = {
  list:     (params)   => api.get('/fees/invoices/', { params }),
  get:      (id)       => api.get(`/fees/invoices/${id}/`),
  markPaid: (id, data) => api.patch(`/fees/invoices/${id}/paid/`, data),
};

export const subscriptionsAPI = {
  list:     ()              => api.get('/fees/subscriptions/'),
  generate: ()              => api.post('/fees/subscriptions/generate/'),
  status:   (params)        => api.get('/fees/subscriptions/status/', { params }),
  pay:      (id, data)      => api.patch(`/fees/subscriptions/${id}/pay/`, data),
};

export const slotsAPI = {
  list:          (params)       => api.get('/slots/', { params }),
  get:           (id)           => api.get(`/slots/${id}/`),
  create:        (data)         => api.post('/slots/', data),
  update:        (id, data)     => api.put(`/slots/${id}/`, data),
  delete:        (id)           => api.delete(`/slots/${id}/`),
  assignCoach:   (id, data)     => api.post(`/slots/${id}/assign-coach/`, data),
  assignStudent: (id, data)     => api.post(`/slots/${id}/assign-student/`, data),
  removeStudent: (slotId, studentId) => api.delete(`/slots/${slotId}/remove-student/${studentId}/`),
  schedule:      ()             => api.get('/slots/schedule/'),
};

export const attendanceAPI = {
  faceScan:       (data)   => api.post('/attendance/face-scan/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  manual:         (data)   => api.post('/attendance/manual/', data),
  studentsToday:  ()       => api.get('/attendance/students/today/'),
  coachesToday:   ()       => api.get('/attendance/coaches/today/'),
  report:         (params) => api.get('/attendance/report/', { params }),
  registerFace:   (data)   => api.post('/attendance/register-face/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  markFeeAbsents: ()       => api.post('/attendance/mark-fee-absents/'),
};

// Public axios (no auth header) for public enrollment endpoints
const publicApi = axios.create({ baseURL: API_BASE });

export const programsAPI = {
  public: ()           => publicApi.get('/programs/public/'),
  list:   ()           => api.get('/programs/'),
  get:    (id)         => api.get(`/programs/${id}/`),
  create: (data)       => api.post('/programs/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data)   => api.patch(`/programs/${id}/`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id)         => api.delete(`/programs/${id}/`),
  toggle: (id, field)  => api.patch(`/programs/${id}/toggle/`, { field }),
};

export const notificationsAPI = {
  list:        () => api.get('/enrollment/notifications/'),
  count:       () => api.get('/enrollment/notifications/count/'),
  markRead:    (id) => api.post(`/enrollment/notifications/${id}/read/`),
  markAllRead: () => api.post('/enrollment/notifications/read-all/'),
  announce:    (data) => api.post('/enrollment/notifications/announce/', data),
};

export const profileAPI = {
  get:               () => api.get('/auth/profile/'),
  update:            (data) => api.patch('/auth/profile/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadAvatar:      (file) => {
    const fd = new FormData();
    fd.append('profile_picture', file);
    return api.post('/auth/profile/avatar/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  changePassword:    (data)  => api.post('/auth/profile/password/', data),
  updateNotifPrefs:  (prefs) => api.patch('/auth/profile/notifications/', { notification_preferences: prefs }),
};

export const enrollmentAPI = {
  // Public
  apply:          (data)    => publicApi.post('/enrollment/apply/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  calculateFee:   (params)  => publicApi.get('/enrollment/calculate-fee/', { params }),
  track:          (appNumber) => publicApi.get('/enrollment/track/', { params: { app_number: appNumber } }),
  paymentInfo:    ()        => publicApi.get('/enrollment/payment-info/'),
  publicCoaches:  ()        => publicApi.get('/enrollment/coaches/'),
  publicSlots:    ()        => publicApi.get('/enrollment/slots/'),

  // Admin — enrollments
  adminList:          (params) => api.get('/enrollment/admin/list/', { params }),
  adminStats:         ()       => api.get('/enrollment/admin/stats/'),
  adminDetail:        (id)     => api.get(`/enrollment/admin/${id}/`),
  adminSetStatus:     (id, data) => api.patch(`/enrollment/admin/${id}/status/`, data),
  pendingAssignments: ()       => api.get('/enrollment/admin/pending-assignment/'),

  // Admin — payments
  paymentList:   (params)    => api.get('/enrollment/admin/payments/', { params }),
  paymentAction: (id, data)  => api.patch(`/enrollment/admin/payments/${id}/`, data),

  // Admin — assignment
  assignCoach: (data) => api.post('/enrollment/admin/assign/', data),

  // Coach
  addNote: (data) => api.post('/enrollment/coach/notes/', data),
};

export const reportsAPI = {
  dashboard:       ()       => api.get('/dashboard/summary/'),
  attendancePdf:   (params) => api.get('/reports/attendance/pdf/', { params, responseType: 'blob' }),
  feesPdf:         (params) => api.get('/reports/fees/pdf/', { params, responseType: 'blob' }),
  salaryPdf:       (params) => api.get('/reports/salary/pdf/', { params, responseType: 'blob' }),
  attendanceExcel: (params) => api.get('/reports/attendance/excel/', { params, responseType: 'blob' }),
};

export default api;
