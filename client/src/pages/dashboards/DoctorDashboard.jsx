import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users,
  FileText,
  Calendar,
  Activity,
  HeartPulse,
  Clock,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';

export default function DoctorDashboard() {
  const location = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const path = location.pathname;

  // Local state
  const [appointments, setAppointments] = useState([]);
  const [dutyStatus, setDutyStatus] = useState(false);
  const [staffId, setStaffId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Diagnosis Modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [diagnosisForm, setDiagnosisForm] = useState({
    diagnosis: '',
    prescription: '',
    status: 'OPD'
  });

  // Fetch data
  const loadData = async () => {
    try {
      setLoading(true);
      const appts = await api.getAppointments();
      setAppointments(appts);

      // Extract doctor details from user context
      if (user?.staffProfile) {
        setDutyStatus(user.staffProfile.isOnDuty);
        setStaffId(user.staffProfile.id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Toggle Duty
  const handleToggleDuty = async () => {
    if (!staffId) return;
    try {
      const res = await api.toggleStaffDuty(staffId);
      setDutyStatus(res.staff.isOnDuty);
      toast({ title: 'Duty Status Updated', description: res.message });
    } catch (err) {
      toast({ title: 'Error', description: 'Could not toggle duty status', variant: 'destructive' });
    }
  };

  // Submit Prescription
  const handlePrescribe = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;

    try {
      // 1. Update appointment with diagnosis & prescription
      await api.updateAppointment(selectedApp.id, {
        status: 'COMPLETED',
        diagnosis: diagnosisForm.diagnosis,
        prescription: diagnosisForm.prescription
      });

      // 2. Update patient health status
      await api.updatePatient(selectedApp.patientId, {
        status: diagnosisForm.status
      });

      toast({ title: 'Diagnosis Recorded', description: 'Prescription details updated successfully' });
      setSelectedApp(null);
      setDiagnosisForm({ diagnosis: '', prescription: '', status: 'OPD' });
      loadData(); // reload
    } catch (err) {
      toast({ title: 'Error', description: err.message || 'Failed to submit prescription', variant: 'destructive' });
    }
  };

  // Filter Appointments
  const todayApps = appointments.filter(a => {
    const todayStr = new Date().toDateString();
    return new Date(a.date).toDateString() === todayStr;
  });

  const pendingApps = appointments.filter(a => a.status === 'PENDING');
  const completedApps = appointments.filter(a => a.status === 'COMPLETED');

  // Overview sub-view
  const renderOverview = () => {
    const doctorStats = [
      { label: "Today's Appointments", value: todayApps.length, icon: Calendar, color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/40' },
      { label: 'Pending Diagnoses', value: pendingApps.length, icon: Clock, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/40' },
      { label: 'Total Consulted', value: completedApps.length, icon: CheckCircle, color: 'text-green-500 bg-green-50 dark:bg-green-950/40' },
      { label: 'Shift Duty', value: dutyStatus ? 'ON DUTY' : 'OFF DUTY', icon: Activity, color: dutyStatus ? 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' : 'text-gray-500 bg-gray-50 dark:bg-gray-950/40' },
    ];

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {doctorStats.map((stat, idx) => (
            <Card key={idx} className="border border-border/40 hover:shadow transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <div className={`p-2 rounded-lg ${stat.color}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold tracking-tight">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Action / Duty card */}
        <Card className="border-medical/10 bg-medical/5">
          <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4 p-6">
            <div>
              <h3 className="font-bold text-lg text-foreground">Set your Duty Availability</h3>
              <p className="text-sm text-muted-foreground">Toggling off duty hides your status from nurse call dashboard</p>
            </div>
            <button
              onClick={handleToggleDuty}
              className={`px-6 py-2.5 rounded-lg text-sm font-bold shadow transition-all ${
                dutyStatus
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-medical hover:bg-medical-hover text-white'
              }`}
            >
              {dutyStatus ? 'Clock Off Duty' : 'Clock On Duty'}
            </button>
          </CardContent>
        </Card>

        {/* Todays Queue */}
        <Card>
          <CardHeader>
            <CardTitle>Today's Consultation Queue</CardTitle>
            <CardDescription>Select patients to diagnose and prescribe medicine</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-muted-foreground">
                <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                  <tr>
                    <th className="px-6 py-3">Patient</th>
                    <th className="px-6 py-3">Symptoms</th>
                    <th className="px-6 py-3">Time</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-foreground">
                  {todayApps.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-8 text-center text-muted-foreground">No appointments scheduled for today.</td>
                    </tr>
                  ) : (
                    todayApps.map((app) => (
                      <tr key={app.id} className="hover:bg-accent/10">
                        <td className="px-6 py-4 font-semibold">{app.patient.user.firstName} {app.patient.user.lastName}</td>
                        <td className="px-6 py-4 text-xs italic truncate max-w-xs">{app.symptoms || 'General Checkup'}</td>
                        <td className="px-6 py-4 text-xs">{new Date(app.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            app.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {app.status === 'PENDING' ? (
                            <button
                              onClick={() => {
                                setSelectedApp(app);
                                setDiagnosisForm({ diagnosis: '', prescription: '', status: app.patient.status });
                              }}
                              className="bg-medical text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-medical-hover"
                            >
                              Prescribe
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-green-600 flex items-center justify-end gap-1">
                              <CheckCircle className="h-3 w-3" /> Prescribed
                            </span>
                          )}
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

  // Patients sub-view
  const renderPatients = () => {
    return (
      <Card className="animate-in fade-in duration-300">
        <CardHeader>
          <CardTitle>My Patients</CardTitle>
          <CardDescription>Patients currently assigned to appointments</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-muted-foreground">
              <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                <tr>
                  <th className="px-6 py-3">Patient Name</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Appointment Date</th>
                  <th className="px-6 py-3">Phone</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y text-foreground">
                {appointments.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-muted-foreground">No patient consultations registered yet.</td>
                  </tr>
                ) : (
                  appointments.map((app) => (
                    <tr key={app.id} className="hover:bg-accent/10">
                      <td className="px-6 py-4 font-semibold">{app.patient.user.firstName} {app.patient.user.lastName}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          app.patient.status === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                          app.patient.status === 'ADMITTED' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {app.patient.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs">{new Date(app.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-xs">{app.patient.user.phone || '—'}</td>
                      <td className="px-6 py-4 text-right">
                        {app.status === 'PENDING' ? (
                          <button
                            onClick={() => setSelectedApp(app)}
                            className="text-medical hover:underline text-xs font-bold"
                          >
                            Diagnose
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">Done</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    );
  };

  // Reports sub-view
  const renderReports = () => {
    const reports = appointments.filter((a) => a.status === 'COMPLETED');

    return (
      <Card className="animate-in fade-in duration-300">
        <CardHeader>
          <CardTitle>Medical Records & Prescriptions</CardTitle>
          <CardDescription>Archive of diagnostics logged by you</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-muted-foreground">
              <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                <tr>
                  <th className="px-6 py-3">Patient</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Diagnosis</th>
                  <th className="px-6 py-3">Prescription</th>
                </tr>
              </thead>
              <tbody className="divide-y text-foreground">
                {reports.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-muted-foreground">No completed medical records.</td>
                  </tr>
                ) : (
                  reports.map((rep) => (
                    <tr key={rep.id} className="hover:bg-accent/10">
                      <td className="px-6 py-4 font-semibold">{rep.patient.user.firstName} {rep.patient.user.lastName}</td>
                      <td className="px-6 py-4 text-xs">{new Date(rep.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-xs font-bold text-red-600 dark:text-red-400">{rep.diagnosis}</td>
                      <td className="px-6 py-4 text-xs text-muted-foreground max-w-sm truncate" title={rep.prescription}>{rep.prescription}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    );
  };

  // Main UI
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Doctor Clinical Dashboard</h1>
        <p className="text-muted-foreground">Welcome, Dr. {user?.lastName || 'Sarah Chen'} • Cardiology Clinic</p>
      </div>

      {path === '/doctor' && renderOverview()}
      {path === '/doctor/patients' && renderPatients()}
      {path === '/doctor/reports' && renderReports()}
      {path === '/doctor/schedule' && renderOverview() /* Schedule uses overview queue */}

      {/* Diagnosis Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg bg-card">
            <CardHeader>
              <CardTitle>Medical Consultation Record</CardTitle>
              <CardDescription>
                Diagnose Patient: <span className="font-bold text-foreground">{selectedApp.patient.user.firstName} {selectedApp.patient.user.lastName}</span>
              </CardDescription>
            </CardHeader>
            <form onSubmit={handlePrescribe}>
              <CardContent className="space-y-4">
                <div className="p-3 bg-accent/40 rounded text-xs space-y-1">
                  <div className="font-semibold text-foreground">Symptom Statement:</div>
                  <div className="italic text-muted-foreground">"{selectedApp.symptoms || 'No symptoms reported'}"</div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Diagnosis Details</label>
                  <textarea
                    rows="3"
                    className="w-full p-2 text-sm border rounded bg-background focus:outline-none focus:ring-1 focus:ring-medical"
                    placeholder="Provide a formal medical diagnosis"
                    required
                    value={diagnosisForm.diagnosis}
                    onChange={(e) => setDiagnosisForm({ ...diagnosisForm, diagnosis: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Prescribed Medications & Instructions</label>
                  <textarea
                    rows="3"
                    className="w-full p-2 text-sm border rounded bg-background focus:outline-none focus:ring-1 focus:ring-medical"
                    placeholder="Medicine names, dosage intervals, duration"
                    required
                    value={diagnosisForm.prescription}
                    onChange={(e) => setDiagnosisForm({ ...diagnosisForm, prescription: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Patient Status Update</label>
                  <select
                    className="w-full p-2 text-sm border rounded bg-background"
                    value={diagnosisForm.status}
                    onChange={(e) => setDiagnosisForm({ ...diagnosisForm, status: e.target.value })}
                  >
                    <option value="OPD">OPD (Outpatient)</option>
                    <option value="ADMITTED">Admit Patient</option>
                    <option value="CRITICAL">Critical Care (ICU)</option>
                    <option value="DISCHARGED">Discharge Patient</option>
                  </select>
                </div>
              </CardContent>
              <div className="flex justify-end gap-3 p-4 border-t">
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 border rounded text-sm font-semibold hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-medical text-white rounded text-sm font-semibold hover:bg-medical-hover"
                >
                  Save Consultation Record
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
