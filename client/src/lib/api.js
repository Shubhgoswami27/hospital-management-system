const API_URL = import.meta.env.VITE_API_URL || '/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('hms_token');

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(`${API_URL}${endpoint}`, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.message || 'Request failed', response.status);
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  logout: () =>
    request('/auth/logout', { method: 'POST' }),

  getMe: () => request('/auth/me'),

  health: () => request('/health'),

  // Admin Dashboard
  getAdminStats: () => request('/admin/stats'),
  getAdminAlerts: () => request('/admin/alerts'),
  getAdminRecentActivity: () => request('/admin/recent-activity'),

  // Patients
  getPatients: () => request('/patients'),
  getPatientById: (id) => request(`/patients/${id}`),
  createPatient: (data) =>
    request('/patients', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updatePatient: (id, data) =>
    request(`/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Beds
  getBeds: () => request('/beds'),
  createBed: (data) =>
    request('/beds', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  assignBed: (id, patientId) =>
    request(`/beds/${id}/assign`, {
      method: 'PUT',
      body: JSON.stringify({ patientId }),
    }),
  releaseBed: (id) =>
    request(`/beds/${id}/release`, {
      method: 'PUT',
    }),
  updateBedStatus: (id, status) =>
    request(`/beds/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  // Staff
  getStaff: () => request('/staff'),
  createStaff: (data) =>
    request('/staff', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateStaff: (id, data) =>
    request(`/staff/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  toggleStaffDuty: (id) =>
    request(`/staff/${id}/toggle-duty`, {
      method: 'PUT',
    }),

  // Billing
  getBills: () => request('/billing'),
  createBill: (data) =>
    request('/billing', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateBillStatus: (id, status) =>
    request(`/billing/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  // Nurse Calls
  getNurseCalls: () => request('/nurse-calls'),
  createNurseCall: () =>
    request('/nurse-calls', {
      method: 'POST',
    }),
  updateNurseCallStatus: (id, status) =>
    request(`/nurse-calls/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  // Appointments
  getAppointments: () => request('/appointments'),
  createAppointment: (data) =>
    request('/appointments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAppointment: (id, data) =>
    request(`/appointments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export { ApiError };
