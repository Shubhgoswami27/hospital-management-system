export const ROLES = {
  ADMIN: 'ADMIN',
  DOCTOR: 'DOCTOR',
  NURSE: 'NURSE',
  RECEPTIONIST: 'RECEPTIONIST',
  PATIENT: 'PATIENT',
};

export const ROLE_LABELS = {
  ADMIN: 'Administrator',
  DOCTOR: 'Doctor',
  NURSE: 'Nurse',
  RECEPTIONIST: 'Receptionist',
  PATIENT: 'Patient',
};

export const ROLE_DASHBOARD_PATHS = {
  ADMIN: '/admin',
  DOCTOR: '/doctor',
  NURSE: '/nurse',
  RECEPTIONIST: '/receptionist',
  PATIENT: '/patient',
};

export const ROLE_NAV_ITEMS = {
  ADMIN: [
    { label: 'Dashboard', path: '/admin', icon: 'LayoutDashboard' },
    { label: 'Patients', path: '/admin/patients', icon: 'Users' },
    { label: 'Beds', path: '/admin/beds', icon: 'Bed' },
    { label: 'Staff', path: '/admin/staff', icon: 'UserCog' },
    { label: 'Billing', path: '/admin/billing', icon: 'Receipt' },
    { label: 'Resources', path: '/admin/resources', icon: 'Package' },
    { label: 'Reports', path: '/admin/reports', icon: 'FileText' },
  ],
  DOCTOR: [
    { label: 'Dashboard', path: '/doctor', icon: 'LayoutDashboard' },
    { label: 'Patients', path: '/doctor/patients', icon: 'Users' },
    { label: 'Reports', path: '/doctor/reports', icon: 'FileText' },
    { label: 'Schedule', path: '/doctor/schedule', icon: 'Calendar' },
  ],
  NURSE: [
    { label: 'Dashboard', path: '/nurse', icon: 'LayoutDashboard' },
    { label: 'Patients', path: '/nurse/patients', icon: 'Users' },
    { label: 'Beds', path: '/nurse/beds', icon: 'Bed' },
    { label: 'Calls', path: '/nurse/calls', icon: 'Bell' },
  ],
  RECEPTIONIST: [
    { label: 'Dashboard', path: '/receptionist', icon: 'LayoutDashboard' },
    { label: 'Check-In', path: '/receptionist/check-in', icon: 'ClipboardCheck' },
    { label: 'Patients', path: '/receptionist/patients', icon: 'Users' },
    { label: 'Billing', path: '/receptionist/billing', icon: 'Receipt' },
  ],
  PATIENT: [
    { label: 'Dashboard', path: '/patient', icon: 'LayoutDashboard' },
    { label: 'Appointments', path: '/patient/appointments', icon: 'Calendar' },
    { label: 'Billing', path: '/patient/billing', icon: 'Receipt' },
    { label: 'Reports', path: '/patient/reports', icon: 'FileText' },
  ],
};
