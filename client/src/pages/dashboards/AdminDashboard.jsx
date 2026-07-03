import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users,
  Bed,
  UserCheck,
  DollarSign,
  AlertTriangle,
  Clock,
  Plus,
  Search,
  UserPlus,
  Stethoscope,
  Activity,
  Package,
  CheckCircle,
  XCircle,
  FileText
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function AdminDashboard() {
  const location = useLocation();
  const { toast } = useToast();
  const path = location.pathname;

  // Global State
  const [stats, setStats] = useState({ totalPatients: 0, availableBeds: 0, staffOnDuty: 0, revenueToday: 0 });
  const [alerts, setAlerts] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sub-module States
  const [patients, setPatients] = useState([]);
  const [beds, setBeds] = useState([]);
  const [staff, setStaff] = useState([]);
  const [bills, setBills] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Register Modal States
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffForm, setStaffForm] = useState({
    email: '', password: 'password123', firstName: '', lastName: '', phone: '',
    role: 'DOCTOR', specialization: '', department: '', ward: '', shift: 'Morning'
  });

  const [showBedModal, setShowBedModal] = useState(false);
  const [bedForm, setBedForm] = useState({ bedNumber: '', type: 'General Ward', ward: 'Ward A' });

  // Load Overview Data
  const loadOverview = async () => {
    try {
      setLoading(true);
      const [sData, aData, rData] = await Promise.all([
        api.getAdminStats(),
        api.getAdminAlerts(),
        api.getAdminRecentActivity()
      ]);
      setStats(sData);
      setAlerts(aData);
      setActivity(rData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load Sub-module Data
  useEffect(() => {
    if (path === '/admin') {
      loadOverview();
    } else if (path === '/admin/patients') {
      api.getPatients().then(setPatients).catch(console.error);
    } else if (path === '/admin/beds') {
      api.getBeds().then(setBeds).catch(console.error);
      api.getPatients().then(setPatients).catch(console.error); // For bed assignment if needed
    } else if (path === '/admin/staff') {
      api.getStaff().then(setStaff).catch(console.error);
    } else if (path === '/admin/billing') {
      api.getBills().then(setBills).catch(console.error);
    }
  }, [path]);

  // Handle Add Staff
  const handleAddStaff = async (e) => {
    e.preventDefault();
    try {
      await api.createStaff(staffForm);
      toast({ title: 'Success', description: 'Staff member registered successfully' });
      setShowStaffModal(false);
      setStaffForm({
        email: '', password: 'password123', firstName: '', lastName: '', phone: '',
        role: 'DOCTOR', specialization: '', department: '', ward: '', shift: 'Morning'
      });
      // reload
      api.getStaff().then(setStaff).catch(console.error);
    } catch (err) {
      toast({ title: 'Error', description: err.message || 'Failed to register staff', variant: 'destructive' });
    }
  };

  // Handle Add Bed
  const handleAddBed = async (e) => {
    e.preventDefault();
    try {
      await api.createBed(bedForm);
      toast({ title: 'Success', description: 'Bed created successfully' });
      setShowBedModal(false);
      setBedForm({ bedNumber: '', type: 'General Ward', ward: 'Ward A' });
      // reload
      api.getBeds().then(setBeds).catch(console.error);
    } catch (err) {
      toast({ title: 'Error', description: err.message || 'Failed to create bed', variant: 'destructive' });
    }
  };

  // Toggle Staff Duty
  const handleToggleDuty = async (id) => {
    try {
      await api.toggleStaffDuty(id);
      toast({ title: 'Success', description: 'Duty status updated' });
      api.getStaff().then(setStaff).catch(console.error);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to update duty status', variant: 'destructive' });
    }
  };

  // Release Bed
  const handleReleaseBed = async (bedId) => {
    try {
      await api.releaseBed(bedId);
      toast({ title: 'Success', description: 'Patient discharged and bed released' });
      api.getBeds().then(setBeds).catch(console.error);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to release bed', variant: 'destructive' });
    }
  };

  // Update Bed Status
  const handleUpdateBedStatus = async (bedId, status) => {
    try {
      await api.updateBedStatus(bedId, status);
      toast({ title: 'Success', description: `Bed status updated to ${status}` });
      api.getBeds().then(setBeds).catch(console.error);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    }
  };

  // ----------------------------------------------------
  // SUB-VIEW RENDERERS
  // ----------------------------------------------------

  // Overview View
  const renderOverview = () => {
    const cardStats = [
      { label: 'Total Patients', value: stats.totalPatients, icon: Users, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950' },
      { label: 'Available Beds', value: stats.availableBeds, icon: Bed, color: 'text-green-600 bg-green-50 dark:bg-green-950' },
      { label: 'Staff On Duty', value: stats.staffOnDuty, icon: UserCheck, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950' },
      { label: 'Revenue Today', value: `$${stats.revenueToday}`, icon: DollarSign, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950' },
    ];

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {cardStats.map((stat) => (
            <Card key={stat.label} className="border border-border/40 shadow-sm hover:shadow transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <div className={`p-2 rounded-lg ${stat.color}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold tracking-tight">
                  {loading ? (
                    <div className="h-8 w-16 bg-muted animate-pulse rounded" />
                  ) : (
                    stat.value
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Alerts Card */}
          <Card className="border-red-100 dark:border-red-950 bg-red-50/10">
            <CardHeader className="flex flex-row items-center gap-2 pb-2">
              <AlertTriangle className="h-5 w-5 text-red-500 animate-bounce" />
              <div>
                <CardTitle>System & Patient Alerts</CardTitle>
                <CardDescription>Real-time updates requiring attention</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No active alerts. All systems operational.</p>
              ) : (
                <div className="space-y-3">
                  {alerts.map((alert, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 bg-card border rounded-lg shadow-sm">
                      <span className="flex h-2 w-2 translate-y-1.5 rounded-full bg-red-600 shrink-0" />
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium leading-none text-foreground">{alert.message}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(alert.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activity Log Card */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2 pb-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <div>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest system transactions</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {activity.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No recent activities recorded.</p>
              ) : (
                <div className="space-y-4">
                  {activity.map((act) => (
                    <div key={act.id} className="flex items-center gap-4">
                      <div className="p-2 bg-accent rounded-full">
                        <Activity className="h-4 w-4 text-medical" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium leading-none">{act.message}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(act.time).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  // Patients View
  const renderPatients = () => {
    const filtered = patients.filter(p =>
      `${p.user.firstName} ${p.user.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.patientId.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by ID or name..."
              className="w-full pl-9 pr-4 py-2 text-sm border rounded-lg bg-background focus:outline-none focus:ring-1 focus:ring-medical"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-muted-foreground">
                <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                  <tr>
                    <th className="px-6 py-3">Patient ID</th>
                    <th className="px-6 py-3">Name</th>
                    <th className="px-6 py-3">Age / Gender</th>
                    <th className="px-6 py-3">Blood Group</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Emergency Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-foreground">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center text-muted-foreground">No patients found.</td>
                    </tr>
                  ) : (
                    filtered.map((p) => (
                      <tr key={p.id} className="hover:bg-accent/10">
                        <td className="px-6 py-4 font-semibold text-medical">{p.patientId}</td>
                        <td className="px-6 py-4">{p.user.firstName} {p.user.lastName}</td>
                        <td className="px-6 py-4">{p.age} / {p.gender}</td>
                        <td className="px-6 py-4 font-mono">{p.bloodGroup || '—'}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            p.status === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                            p.status === 'ADMITTED' ? 'bg-blue-100 text-blue-800' :
                            p.status === 'DISCHARGED' ? 'bg-gray-100 text-gray-800' : 'bg-green-100 text-green-800'
                          }`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">
                          <div>{p.emergencyContact}</div>
                          <div className="text-xs">{p.emergencyPhone}</div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Beds View
  const renderBeds = () => {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Bed Inventory Map</h2>
            <p className="text-sm text-muted-foreground">Real-time status of hospital wards</p>
          </div>
          <button
            onClick={() => setShowBedModal(true)}
            className="flex items-center gap-2 bg-medical text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-medical-hover transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Bed
          </button>
        </div>

        {/* Wards Layout */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {['Ward A', 'Ward B', 'Ward C'].map((ward) => {
            const wardBeds = beds.filter((b) => b.ward === ward);
            return (
              <Card key={ward}>
                <CardHeader className="bg-accent/20 border-b pb-3">
                  <CardTitle className="text-md font-bold">{ward}</CardTitle>
                  <CardDescription>
                    {wardBeds.filter(b => b.status === 'AVAILABLE').length} of {wardBeds.length} available
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 grid grid-cols-2 gap-3">
                  {wardBeds.map((bed) => (
                    <div
                      key={bed.id}
                      className={`p-3 rounded-lg border text-sm flex flex-col justify-between h-28 transition-all hover:-translate-y-0.5 hover:shadow-sm ${
                        bed.status === 'AVAILABLE' ? 'border-green-200 bg-green-50/10 dark:bg-green-950/10' :
                        bed.status === 'OCCUPIED' ? 'border-blue-200 bg-blue-50/10 dark:bg-blue-950/10' :
                        'border-amber-200 bg-amber-50/10 dark:bg-amber-950/10'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-foreground text-md">{bed.bedNumber}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          bed.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' :
                          bed.status === 'OCCUPIED' ? 'bg-blue-100 text-blue-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {bed.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        <div className="font-semibold">{bed.type}</div>
                        {bed.patient && (
                          <div className="text-foreground font-medium mt-1 truncate">
                            {bed.patient.user.firstName} {bed.patient.user.lastName}
                          </div>
                        )}
                      </div>
                      {bed.status === 'OCCUPIED' && (
                        <button
                          onClick={() => handleReleaseBed(bed.id)}
                          className="mt-2 text-[10px] text-red-600 hover:underline text-left"
                        >
                          Release / Discharge
                        </button>
                      )}
                      {bed.status === 'AVAILABLE' && (
                        <div className="flex gap-2 mt-2">
                          <button
                            onClick={() => handleUpdateBedStatus(bed.id, 'RESERVED')}
                            className="text-[10px] text-amber-600 hover:underline"
                          >
                            Reserve
                          </button>
                        </div>
                      )}
                      {bed.status === 'RESERVED' && (
                        <button
                          onClick={() => handleUpdateBedStatus(bed.id, 'AVAILABLE')}
                          className="mt-2 text-[10px] text-green-600 hover:underline text-left"
                        >
                          Mark Available
                        </button>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Create Bed Modal */}
        {showBedModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <Card className="w-full max-w-md bg-card">
              <CardHeader>
                <CardTitle>Create New Bed</CardTitle>
                <CardDescription>Configure and add a bed to hospital ward inventory</CardDescription>
              </CardHeader>
              <form onSubmit={handleAddBed}>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Bed Number</label>
                    <input
                      type="text"
                      className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                      required
                      placeholder="e.g. Bed-104"
                      value={bedForm.bedNumber}
                      onChange={(e) => setBedForm({ ...bedForm, bedNumber: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Bed Type</label>
                    <select
                      className="w-full p-2 text-sm border rounded bg-background"
                      value={bedForm.type}
                      onChange={(e) => setBedForm({ ...bedForm, type: e.target.value })}
                    >
                      <option value="General Ward">General Ward</option>
                      <option value="ICU">ICU</option>
                      <option value="Semi-Private">Semi-Private</option>
                      <option value="Private Room">Private Room</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Ward Allocation</label>
                    <select
                      className="w-full p-2 text-sm border rounded bg-background"
                      value={bedForm.ward}
                      onChange={(e) => setBedForm({ ...bedForm, ward: e.target.value })}
                    >
                      <option value="Ward A">Ward A</option>
                      <option value="Ward B">Ward B</option>
                      <option value="Ward C">Ward C</option>
                    </select>
                  </div>
                </CardContent>
                <div className="flex justify-end gap-3 p-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowBedModal(false)}
                    className="px-4 py-2 border rounded text-sm font-semibold hover:bg-accent"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-medical text-white rounded text-sm font-semibold hover:bg-medical-hover"
                  >
                    Create Bed
                  </button>
                </div>
              </form>
            </Card>
          </div>
        )}
      </div>
    );
  };

  // Staff View
  const renderStaff = () => {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Staff Directory</h2>
            <p className="text-sm text-muted-foreground">Manage administrative and medical staff</p>
          </div>
          <button
            onClick={() => setShowStaffModal(true)}
            className="flex items-center gap-2 bg-medical text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-medical-hover transition-colors"
          >
            <UserPlus className="h-4 w-4" /> Add Staff Member
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {staff.map((member) => (
            <Card key={member.id} className="border border-border/40 hover:shadow transition-shadow">
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div>
                  <CardTitle className="text-md">
                    {member.user.firstName} {member.user.lastName}
                  </CardTitle>
                  <CardDescription className="text-xs font-semibold text-medical mt-0.5">
                    {member.employeeId} • {member.user.role}
                  </CardDescription>
                </div>
                <div className={`px-2 py-1 rounded text-[10px] font-bold ${
                  member.isOnDuty ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {member.isOnDuty ? 'ON DUTY' : 'OFF DUTY'}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div>
                    <span className="font-semibold block text-foreground">Specialization</span>
                    {member.specialization || '—'}
                  </div>
                  <div>
                    <span className="font-semibold block text-foreground">Department</span>
                    {member.department || '—'}
                  </div>
                  <div>
                    <span className="font-semibold block text-foreground">Shift</span>
                    {member.shift || '—'}
                  </div>
                  <div>
                    <span className="font-semibold block text-foreground">Ward Assigned</span>
                    {member.ward || '—'}
                  </div>
                </div>

                <div className="flex gap-3 pt-2 border-t text-xs">
                  <button
                    onClick={() => handleToggleDuty(member.id)}
                    className="flex-1 text-center py-2 bg-accent hover:bg-accent/80 font-semibold rounded transition-colors"
                  >
                    Toggle Duty status
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Add Staff Modal */}
        {showStaffModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <Card className="w-full max-w-lg bg-card max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle>Register New Staff Member</CardTitle>
                <CardDescription>Creates system user credentials and staff profile</CardDescription>
              </CardHeader>
              <form onSubmit={handleAddStaff}>
                <CardContent className="space-y-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold">Role Type</label>
                    <select
                      className="w-full p-2 text-sm border rounded bg-background"
                      value={staffForm.role}
                      onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                    >
                      <option value="DOCTOR">Doctor</option>
                      <option value="NURSE">Nurse</option>
                      <option value="RECEPTIONIST">Receptionist</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">First Name</label>
                    <input
                      type="text"
                      className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                      required
                      value={staffForm.firstName}
                      onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Last Name</label>
                    <input
                      type="text"
                      className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                      required
                      value={staffForm.lastName}
                      onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Email Address</label>
                    <input
                      type="email"
                      className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                      required
                      value={staffForm.email}
                      onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Temporary Password</label>
                    <input
                      type="text"
                      className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                      required
                      value={staffForm.password}
                      onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Phone Number</label>
                    <input
                      type="text"
                      className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                      value={staffForm.phone}
                      onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Department</label>
                    <input
                      type="text"
                      className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                      value={staffForm.department}
                      onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                    />
                  </div>
                  {staffForm.role === 'DOCTOR' && (
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-xs font-semibold">Specialization</label>
                      <input
                        type="text"
                        placeholder="e.g. Cardiology"
                        className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                        value={staffForm.specialization}
                        onChange={(e) => setStaffForm({ ...staffForm, specialization: e.target.value })}
                      />
                    </div>
                  )}
                  {staffForm.role === 'NURSE' && (
                    <>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold">Ward assignment</label>
                        <input
                          type="text"
                          placeholder="e.g. Ward A"
                          className="w-full p-2 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-medical"
                          value={staffForm.ward}
                          onChange={(e) => setStaffForm({ ...staffForm, ward: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold">Shift Schedule</label>
                        <select
                          className="w-full p-2 text-sm border rounded bg-background"
                          value={staffForm.shift}
                          onChange={(e) => setStaffForm({ ...staffForm, shift: e.target.value })}
                        >
                          <option value="Morning">Morning</option>
                          <option value="Evening">Evening</option>
                          <option value="Night">Night</option>
                        </select>
                      </div>
                    </>
                  )}
                </CardContent>
                <div className="flex justify-end gap-3 p-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowStaffModal(false)}
                    className="px-4 py-2 border rounded text-sm font-semibold hover:bg-accent"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-medical text-white rounded text-sm font-semibold hover:bg-medical-hover"
                  >
                    Add Staff
                  </button>
                </div>
              </form>
            </Card>
          </div>
        )}
      </div>
    );
  };

  // Billing View
  const renderBilling = () => {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <h2 className="text-lg font-bold">Billing Records</h2>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-muted-foreground">
                <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                  <tr>
                    <th className="px-6 py-3">Invoice Number</th>
                    <th className="px-6 py-3">Patient</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-foreground">
                  {bills.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center text-muted-foreground">No invoices generated yet.</td>
                    </tr>
                  ) : (
                    bills.map((bill) => (
                      <tr key={bill.id} className="hover:bg-accent/10">
                        <td className="px-6 py-4 font-mono font-semibold text-medical">{bill.billNumber}</td>
                        <td className="px-6 py-4">
                          <div className="font-semibold">{bill.patient.user.firstName} {bill.patient.user.lastName}</div>
                          <div className="text-xs text-muted-foreground">{bill.patient.patientId}</div>
                        </td>
                        <td className="px-6 py-4 text-xs max-w-xs truncate">{bill.description || 'General charges'}</td>
                        <td className="px-6 py-4 text-xs">{new Date(bill.date).toLocaleDateString()}</td>
                        <td className="px-6 py-4 font-bold">${bill.amount.toFixed(2)}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${
                            bill.status === 'PAID' ? 'bg-green-100 text-green-800' :
                            bill.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {bill.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Reports view (CSS Charts)
  const renderReports = () => {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div>
          <h2 className="text-lg font-bold">Analytics & Diagnostic Reports</h2>
          <p className="text-sm text-muted-foreground">Operational summaries and data metrics</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Bed Occupancy Percentage */}
          <Card>
            <CardHeader>
              <CardTitle>Bed Allocation Rate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span>General Wards</span>
                <span className="font-bold">64% Occupied</span>
              </div>
              <div className="w-full bg-accent rounded-full h-2.5">
                <div className="bg-medical h-2.5 rounded-full" style={{ width: '64%' }}></div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span>ICU Ward</span>
                <span className="font-bold">20% Occupied</span>
              </div>
              <div className="w-full bg-accent rounded-full h-2.5">
                <div className="bg-red-500 h-2.5 rounded-full" style={{ width: '20%' }}></div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span>Private Rooms</span>
                <span className="font-bold">50% Occupied</span>
              </div>
              <div className="w-full bg-accent rounded-full h-2.5">
                <div className="bg-amber-500 h-2.5 rounded-full" style={{ width: '50%' }}></div>
              </div>
            </CardContent>
          </Card>

          {/* Department Staffing */}
          <Card>
            <CardHeader>
              <CardTitle>Staff Distribution by Department</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-4">
                <div className="w-24 text-muted-foreground">Cardiology</div>
                <div className="flex-1 bg-accent h-4 rounded overflow-hidden">
                  <div className="bg-blue-600 h-full text-[10px] text-white flex items-center justify-end pr-2 font-bold" style={{ width: '45%' }}>3 staff</div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-24 text-muted-foreground">Front Desk</div>
                <div className="flex-1 bg-accent h-4 rounded overflow-hidden">
                  <div className="bg-purple-600 h-full text-[10px] text-white flex items-center justify-end pr-2 font-bold" style={{ width: '30%' }}>2 staff</div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-24 text-muted-foreground">General Ward</div>
                <div className="flex-1 bg-accent h-4 rounded overflow-hidden">
                  <div className="bg-green-600 h-full text-[10px] text-white flex items-center justify-end pr-2 font-bold" style={{ width: '75%' }}>5 staff</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  // Main Router render
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin System Panel</h1>
          <p className="text-muted-foreground">
            {path === '/admin' ? 'HMS overview statistics and alerts dashboard' : `HMS Admin / ${path.split('/')[2].toUpperCase()}`}
          </p>
        </div>
      </div>

      {path === '/admin' && renderOverview()}
      {path === '/admin/patients' && renderPatients()}
      {path === '/admin/beds' && renderBeds()}
      {path === '/admin/staff' && renderStaff()}
      {path === '/admin/billing' && renderBilling()}
      {path === '/admin/reports' && renderReports()}
      {path === '/admin/resources' && renderReports() /* Resource placeholder */}
    </div>
  );
}
