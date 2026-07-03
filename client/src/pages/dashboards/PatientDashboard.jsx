import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Bell,
  Calendar,
  Receipt,
  FileText,
  User,
  HeartPulse,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Clock,
  Phone,
  Plus
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export default function PatientDashboard() {
  const location = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const path = location.pathname;

  // Local Data State
  const [appointments, setAppointments] = useState([]);
  const [bills, setBills] = useState([]);
  const [activeCall, setActiveCall] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [showApptModal, setShowApptModal] = useState(false);
  const [apptForm, setApptForm] = useState({ doctorId: '', date: '', symptoms: '' });

  // Load patient portal details
  const loadData = async () => {
    try {
      setLoading(true);
      const [aData, bData, nData, sData] = await Promise.all([
        api.getAppointments(),
        api.getBills(),
        api.getNurseCalls(),
        api.getStaff()
      ]);

      setAppointments(aData);
      setBills(bData);
      setDoctors(sData.filter(m => m.user.role === 'DOCTOR'));

      // Check if there is an active call pending for this patient
      const patientId = user?.patientProfile?.id;
      const myActiveCall = nData.find(c => c.patientId === patientId && c.status !== 'RESOLVED');
      setActiveCall(myActiveCall || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadData();

      // Listen for updates on calls
      const socket = io(SOCKET_URL, { withCredentials: true });
      socket.emit('join:role', { role: 'PATIENT', userId: user.id });

      socket.on('nurse:callStatusChanged', (call) => {
        if (call.patientId === user.patientProfile?.id) {
          if (call.status === 'RESOLVED') {
            setActiveCall(null);
            toast({ title: 'Nurse Resolved Call', description: 'Assistance call has been marked as resolved.' });
          } else {
            setActiveCall(call);
            toast({
              title: `Call ${call.status}`,
              description: `Nurse call status updated to ${call.status}`
            });
          }
          // reload appointments and data
          loadData();
        }
      });

      return () => socket.disconnect();
    }
  }, [user]);

  // Request Nurse Call
  const handleTriggerNurseCall = async () => {
    if (activeCall) {
      toast({
        title: 'Already Called',
        description: 'A nurse is already assigned or notified of your emergency. Please wait.',
        variant: 'destructive'
      });
      return;
    }

    try {
      const res = await api.createNurseCall();
      setActiveCall(res.nurseCall);
      toast({
        title: 'Emergency Call Sent',
        description: 'Nurses at the station have been alerted immediately.',
        variant: 'destructive'
      });
    } catch (err) {
      toast({ title: 'Failed to Send', description: err.message || 'Error occurred', variant: 'destructive' });
    }
  };

  // Submit appointment request
  const handleRequestAppointment = async (e) => {
    e.preventDefault();
    if (!user?.patientProfile) return;

    try {
      await api.createAppointment({
        patientId: user.patientProfile.id,
        doctorId: apptForm.doctorId,
        date: apptForm.date,
        symptoms: apptForm.symptoms
      });

      toast({ title: 'Appointment Requested', description: 'Your appointment is booked successfully.' });
      setShowApptModal(false);
      setApptForm({ doctorId: '', date: '', symptoms: '' });
      loadData();
    } catch (err) {
      toast({ title: 'Failed to Request', description: err.message || 'Error occurred', variant: 'destructive' });
    }
  };

  // Download Invoice PDF
  const handleDownloadBill = async (billId, billNumber) => {
    try {
      const token = localStorage.getItem('hms_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/billing/${billId}/pdf`, {
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });

      if (!response.ok) {
        throw new Error('Failed to download invoice PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${billNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast({ title: 'Invoice Downloaded', description: `Invoice ${billNumber} has been downloaded successfully.` });
    } catch (err) {
      toast({ title: 'Download Failed', description: err.message || 'Error occurred', variant: 'destructive' });
    }
  };

  // Download Medical Report PDF
  const handleDownloadReport = async (apptId) => {
    try {
      const token = localStorage.getItem('hms_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/appointments/${apptId}/pdf`, {
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });

      if (!response.ok) {
        throw new Error('Failed to download report PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medical-report-${apptId.substring(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast({ title: 'Report Downloaded', description: 'Medical report has been downloaded successfully.' });
    } catch (err) {
      toast({ title: 'Download Failed', description: err.message || 'Error occurred', variant: 'destructive' });
    }
  };

  // Views Renders
  const renderOverview = () => {
    const totalPaid = bills.filter(b => b.status === 'PAID').reduce((sum, b) => sum + b.amount, 0);
    const totalPending = bills.filter(b => b.status !== 'PAID').reduce((sum, b) => sum + b.amount, 0);

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        {/* Emergency Call Panel */}
        <Card className={`border-2 ${activeCall ? 'border-red-500 bg-red-500/5' : 'border-medical/20 bg-medical/5'}`}>
          <CardContent className="flex flex-col md:flex-row items-center justify-between gap-6 p-6">
            <div className="space-y-1 text-center md:text-left">
              <h2 className="text-xl font-bold text-foreground">Need Immediate Nurse Assistance?</h2>
              <p className="text-sm text-muted-foreground">
                {activeCall
                  ? `Nurse call registered. Current status: ${activeCall.status.toUpperCase()}`
                  : 'Press the alert button to summon the on-duty ward nurse to your bed.'}
              </p>
            </div>
            <button
              onClick={handleTriggerNurseCall}
              className={`flex items-center gap-2 px-8 py-4 rounded-full font-bold shadow-lg transition-all ${
                activeCall
                  ? 'bg-amber-500 hover:bg-amber-600 text-white animate-pulse'
                  : 'bg-red-600 hover:bg-red-700 text-white hover:scale-105'
              }`}
            >
              <Bell className="h-6 w-6" /> {activeCall ? 'Nurse Alert Active' : 'Summon Nurse Call'}
            </button>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Patient Details Profile */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-md flex items-center gap-2">
                <User className="h-5 w-5 text-medical" /> Personal Clinical File
              </CardTitle>
              <CardDescription>Demographics and file credentials</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 text-sm text-foreground">
              <div>
                <span className="font-semibold block text-xs text-muted-foreground">Patient ID</span>
                <span className="font-mono text-medical font-bold text-md">{user?.patientProfile?.patientId || '—'}</span>
              </div>
              <div>
                <span className="font-semibold block text-xs text-muted-foreground">Current Ward Status</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    user?.patientProfile?.status === 'ADMITTED' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {user?.patientProfile?.status || 'OPD'}
                  </span>
                  {user?.patientProfile?.status === 'ADMITTED' && user?.patientProfile?.beds && user.patientProfile.beds.length > 0 && (
                    <span className="text-xs font-mono font-bold text-medical bg-medical/10 px-2 py-0.5 rounded">
                      {user.patientProfile.beds[0].bedNumber} ({user.patientProfile.beds[0].ward})
                    </span>
                  )}
                </div>
              </div>
              <div>
                <span className="font-semibold block text-xs text-muted-foreground">Age / Gender</span>
                {user?.patientProfile?.age || '—'} years • {user?.patientProfile?.gender || '—'}
              </div>
              <div>
                <span className="font-semibold block text-xs text-muted-foreground">Blood Group Type</span>
                <span className="font-mono font-bold text-foreground">{user?.patientProfile?.bloodGroup || '—'}</span>
              </div>
              <div className="sm:col-span-2 border-t pt-3 mt-1">
                <span className="font-semibold block text-xs text-muted-foreground mb-1">Emergency Contact Representative</span>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <div>{user?.patientProfile?.emergencyContact || '—'}</div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Phone className="h-3 w-3" /> {user?.patientProfile?.emergencyPhone || '—'}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account/Bills summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-md">Billing Overview</CardTitle>
              <CardDescription>Payment totals</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 bg-green-50/50 rounded-lg dark:bg-green-950/10">
                <span className="text-xs text-muted-foreground block">Total Paid Bills</span>
                <span className="text-2xl font-bold text-green-600">${totalPaid.toFixed(2)}</span>
              </div>
              <div className="p-3 bg-amber-50/50 rounded-lg dark:bg-amber-950/10">
                <span className="text-xs text-muted-foreground block">Outstanding Balance</span>
                <span className="text-2xl font-bold text-amber-600">${totalPending.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Next Scheduled Appointment */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>My Scheduled Visits</CardTitle>
              <CardDescription>List of doctor clinic reservations</CardDescription>
            </div>
            <button
              onClick={() => setShowApptModal(true)}
              className="bg-medical hover:bg-medical-hover text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1"
            >
              <Plus className="h-4 w-4" /> Request Visit
            </button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-muted-foreground">
                <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                  <tr>
                    <th className="px-6 py-3">Doctor</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Symptoms</th>
                    <th className="px-6 py-3">Consultation Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-foreground">
                  {appointments.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-muted-foreground">No clinic visits booked.</td>
                    </tr>
                  ) : (
                    appointments.map((app) => (
                      <tr key={app.id} className="hover:bg-accent/10">
                        <td className="px-6 py-4 font-semibold">Dr. {app.doctor.user.lastName} ({app.doctor.specialization})</td>
                        <td className="px-6 py-4 text-xs">{new Date(app.date).toLocaleString()}</td>
                        <td className="px-6 py-4 text-xs max-w-xs truncate">{app.symptoms || 'General Checkup'}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            app.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                            app.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {app.status}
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

  // Medical Records sub-view
  const renderReports = () => {
    const logs = appointments.filter((a) => a.status === 'COMPLETED');

    return (
      <Card className="animate-in fade-in duration-300">
        <CardHeader>
          <CardTitle>Medical Reports & Prescriptions</CardTitle>
          <CardDescription>Official prescription files compiled by doctors</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No medical consultations recorded.</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="p-4 border rounded-xl space-y-3 bg-accent/10">
                <div className="flex justify-between items-start border-b pb-2">
                  <div>
                    <h3 className="font-bold text-foreground">Dr. {log.doctor.user.firstName} {log.doctor.user.lastName}</h3>
                    <p className="text-xs text-muted-foreground">{log.doctor.specialization} Clinic</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground">{new Date(log.date).toLocaleDateString()}</span>
                    <button
                      onClick={() => handleDownloadReport(log.id)}
                      className="text-medical hover:text-medical-hover font-semibold text-xs inline-flex items-center gap-1 border border-medical/30 hover:border-medical rounded px-2 py-1 bg-background transition-colors"
                    >
                      <FileText className="h-3.5 w-3.5" /> Report PDF
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <span className="font-semibold text-foreground block mb-0.5">Diagnosed Issue</span>
                    <span className="text-red-600 font-bold bg-red-50 dark:bg-red-950/20 px-2 py-0.5 rounded">{log.diagnosis}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-foreground block mb-0.5">Symptom History</span>
                    <span className="text-muted-foreground italic">"{log.symptoms}"</span>
                  </div>
                  <div className="sm:col-span-2 pt-2 border-t mt-1">
                    <span className="font-semibold text-foreground block mb-1">Prescription Instructions</span>
                    <p className="text-xs font-mono text-foreground bg-card p-3 rounded border whitespace-pre-line">{log.prescription}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    );
  };

  // Billing sub-view
  const renderBilling = () => {
    return (
      <Card className="animate-in fade-in duration-300">
        <CardHeader>
          <CardTitle>My Invoices</CardTitle>
          <CardDescription>Historical overview of bill statements</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-muted-foreground">
              <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                <tr>
                  <th className="px-6 py-3">Bill Number</th>
                  <th className="px-6 py-3">Charges Breakdown</th>
                  <th className="px-6 py-3">Invoice Date</th>
                  <th className="px-6 py-3">Amount Due</th>
                  <th className="px-6 py-3">Payment status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y text-foreground">
                {bills.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-muted-foreground">No invoices charged to your file.</td>
                  </tr>
                ) : (
                  bills.map((bill) => (
                    <tr key={bill.id} className="hover:bg-accent/10">
                      <td className="px-6 py-4 font-mono font-semibold text-medical">{bill.billNumber}</td>
                      <td className="px-6 py-4 text-xs max-w-sm truncate">{bill.description || 'Clinical consultation charges'}</td>
                      <td className="px-6 py-4 text-xs">{new Date(bill.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 font-bold">${bill.amount.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          bill.status === 'PAID' ? 'bg-green-100 text-green-800' :
                          bill.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {bill.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDownloadBill(bill.id, bill.billNumber)}
                          className="text-medical hover:text-medical-hover hover:underline inline-flex items-center gap-1 font-semibold text-xs"
                        >
                          <FileText className="h-3.5 w-3.5" /> Invoice PDF
                        </button>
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

  // Main UI Render
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Patient Health Portal</h1>
        <p className="text-muted-foreground">Welcome back, {user?.firstName} {user?.lastName}</p>
      </div>

      {path === '/patient' && renderOverview()}
      {path === '/patient/appointments' && renderOverview() /* Appointments are in overview list */}
      {path === '/patient/billing' && renderBilling()}
      {path === '/patient/reports' && renderReports()}

      {/* Book Appointment Modal */}
      {showApptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md bg-card">
            <CardHeader>
              <CardTitle>Schedule Doctor Visit</CardTitle>
              <CardDescription>Book a slot with an available clinic doctor</CardDescription>
            </CardHeader>
            <form onSubmit={handleRequestAppointment}>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Select Clinic Doctor</label>
                  <select
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={apptForm.doctorId}
                    onChange={(e) => setApptForm({ ...apptForm, doctorId: e.target.value })}
                  >
                    <option value="">-- Choose Doctor --</option>
                    {doctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        Dr. {doc.user.lastName} ({doc.specialization})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Preferred Appointment Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={apptForm.date}
                    onChange={(e) => setApptForm({ ...apptForm, date: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Describe your Symptoms</label>
                  <textarea
                    rows="3"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    placeholder="Provide details on symptom onset, duration"
                    value={apptForm.symptoms}
                    onChange={(e) => setApptForm({ ...apptForm, symptoms: e.target.value })}
                  />
                </div>
              </CardContent>
              <div className="flex justify-end gap-3 p-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowApptModal(false)}
                  className="px-4 py-2 border rounded text-sm font-semibold hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-medical text-white rounded text-sm font-semibold hover:bg-medical-hover"
                >
                  Request Appointment
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
