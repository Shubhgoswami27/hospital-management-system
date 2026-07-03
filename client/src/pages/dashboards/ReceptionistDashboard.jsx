import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users,
  ClipboardCheck,
  Receipt,
  Calendar,
  Plus,
  Search,
  UserPlus,
  BookOpen,
  DollarSign,
  Activity,
  Bed,
  CheckCircle,
  FileText
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';

export default function ReceptionistDashboard() {
  const location = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const path = location.pathname;

  // Local Data State
  const [patients, setPatients] = useState([]);
  const [staff, setStaff] = useState([]);
  const [beds, setBeds] = useState([]);
  const [bills, setBills] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Modals State
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [patientForm, setPatientForm] = useState({
    email: '', password: 'password123', firstName: '', lastName: '', phone: '',
    age: '', gender: 'Male', bloodGroup: 'O+', emergencyContact: '', emergencyPhone: '',
    address: '', status: 'OPD'
  });

  const [showApptModal, setShowApptModal] = useState(false);
  const [apptForm, setApptForm] = useState({ patientId: '', doctorId: '', date: '', symptoms: '' });

  const [showBillModal, setShowBillModal] = useState(false);
  const [billForm, setBillForm] = useState({ patientId: '', amount: '', description: '', status: 'PENDING' });

  const [showBedModal, setShowBedModal] = useState(false);
  const [bedForm, setBedForm] = useState({ bedId: '', patientId: '' });

  // Load backend data
  const loadData = async () => {
    try {
      setLoading(true);
      const [pData, sData, bData, billData, aData] = await Promise.all([
        api.getPatients(),
        api.getStaff(),
        api.getBeds(),
        api.getBills(),
        api.getAppointments()
      ]);
      setPatients(pData);
      // Filter out only DOCTOR staff
      setStaff(sData.filter((member) => member.user.role === 'DOCTOR'));
      setBeds(bData);
      setBills(billData);
      setAppointments(aData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Form Submissions
  const handleCreatePatient = async (e) => {
    e.preventDefault();
    try {
      await api.createPatient(patientForm);
      toast({ title: 'Success', description: 'Patient registered successfully' });
      setShowPatientModal(false);
      setPatientForm({
        email: '', password: 'password123', firstName: '', lastName: '', phone: '',
        age: '', gender: 'Male', bloodGroup: 'O+', emergencyContact: '', emergencyPhone: '',
        address: '', status: 'OPD'
      });
      loadData();
    } catch (err) {
      toast({ title: 'Registration Failed', description: err.message || 'Error occurred', variant: 'destructive' });
    }
  };

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    try {
      await api.createAppointment(apptForm);
      toast({ title: 'Appointment Booked', description: 'Scheduled patient consultation successfully' });
      setShowApptModal(false);
      setApptForm({ patientId: '', doctorId: '', date: '', symptoms: '' });
      loadData();
    } catch (err) {
      toast({ title: 'Failed to Book', description: err.message || 'Error occurred', variant: 'destructive' });
    }
  };

  const handleCreateBill = async (e) => {
    e.preventDefault();
    try {
      await api.createBill(billForm);
      toast({ title: 'Bill Generated', description: 'Invoice successfully created' });
      setShowBillModal(false);
      setBillForm({ patientId: '', amount: '', description: '', status: 'PENDING' });
      loadData();
    } catch (err) {
      toast({ title: 'Failed to Generate Bill', description: err.message || 'Error occurred', variant: 'destructive' });
    }
  };

  const handleAssignBed = async (e) => {
    e.preventDefault();
    try {
      await api.assignBed(bedForm.bedId, bedForm.patientId);
      toast({ title: 'Bed Allocated', description: 'Patient assigned to the room' });
      setShowBedModal(false);
      setBedForm({ bedId: '', patientId: '' });
      loadData();
    } catch (err) {
      toast({ title: 'Allocation Failed', description: err.message || 'Error occurred', variant: 'destructive' });
    }
  };

  const handleUpdateBillPayment = async (billId, status) => {
    try {
      await api.updateBillStatus(billId, status);
      toast({ title: 'Invoice Updated', description: `Payment marked as ${status}` });
      loadData();
    } catch (err) {
      toast({ title: 'Failed to update', description: 'Error occurred', variant: 'destructive' });
    }
  };

  // Views Renders
  const renderOverview = () => {
    const receptionistStats = [
      { label: 'Registered Patients', value: patients.length, icon: Users, color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/40' },
      { label: 'Appointments Booked', value: appointments.length, icon: Calendar, color: 'text-purple-500 bg-purple-50 dark:bg-purple-950/40' },
      { label: 'Total Invoices', value: bills.length, icon: Receipt, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/40' },
      { label: 'Available Beds', value: beds.filter(b => b.status === 'AVAILABLE').length, icon: Bed, color: 'text-green-500 bg-green-50 dark:bg-green-950/40' },
    ];

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {receptionistStats.map((stat, idx) => (
            <Card key={idx}>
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

        {/* Quick Action Panel */}
        <Card>
          <CardHeader>
            <CardTitle>Reception Quick Actions</CardTitle>
            <CardDescription>Front-desk operational shortcuts</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              onClick={() => setShowPatientModal(true)}
              className="flex items-center gap-3 p-4 border rounded-xl hover:bg-accent/30 text-left transition-colors"
            >
              <div className="p-3 bg-blue-50 text-blue-600 rounded-lg dark:bg-blue-950/40">
                <UserPlus className="h-6 w-6" />
              </div>
              <div>
                <span className="font-semibold block text-sm">Register Patient</span>
                <span className="text-xs text-muted-foreground">Create Patient file</span>
              </div>
            </button>

            <button
              onClick={() => setShowApptModal(true)}
              className="flex items-center gap-3 p-4 border rounded-xl hover:bg-accent/30 text-left transition-colors"
            >
              <div className="p-3 bg-purple-50 text-purple-600 rounded-lg dark:bg-purple-950/40">
                <BookOpen className="h-6 w-6" />
              </div>
              <div>
                <span className="font-semibold block text-sm">Book Appointment</span>
                <span className="text-xs text-muted-foreground">Schedule doctor visit</span>
              </div>
            </button>

            <button
              onClick={() => setShowBedModal(true)}
              className="flex items-center gap-3 p-4 border rounded-xl hover:bg-accent/30 text-left transition-colors"
            >
              <div className="p-3 bg-green-50 text-green-600 rounded-lg dark:bg-green-950/40">
                <Bed className="h-6 w-6" />
              </div>
              <div>
                <span className="font-semibold block text-sm">Allocate Bed</span>
                <span className="text-xs text-muted-foreground">Admit patient to ward</span>
              </div>
            </button>

            <button
              onClick={() => setShowBillModal(true)}
              className="flex items-center gap-3 p-4 border rounded-xl hover:bg-accent/30 text-left transition-colors"
            >
              <div className="p-3 bg-amber-50 text-amber-600 rounded-lg dark:bg-amber-950/40">
                <DollarSign className="h-6 w-6" />
              </div>
              <div>
                <span className="font-semibold block text-sm">Generate Invoice</span>
                <span className="text-xs text-muted-foreground">Log billing charges</span>
              </div>
            </button>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Patients sub-view
  const renderPatients = () => {
    return (
      <Card className="animate-in fade-in duration-300">
        <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
          <div>
            <CardTitle>HMS Patient Records</CardTitle>
            <CardDescription>All patient directories</CardDescription>
          </div>
          <button
            onClick={() => setShowPatientModal(true)}
            className="bg-medical text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-medical-hover flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Add Patient
          </button>
        </CardHeader>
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
                {patients.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-muted-foreground">No patients registered.</td>
                  </tr>
                ) : (
                  patients.map((p) => (
                    <tr key={p.id} className="hover:bg-accent/10">
                      <td className="px-6 py-4 font-semibold text-medical">{p.patientId}</td>
                      <td className="px-6 py-4 font-medium">{p.user.firstName} {p.user.lastName}</td>
                      <td className="px-6 py-4">{p.age} / {p.gender}</td>
                      <td className="px-6 py-4 font-mono">{p.bloodGroup || '—'}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          p.status === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                          p.status === 'ADMITTED' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <div>{p.emergencyContact}</div>
                        <div className="text-muted-foreground">{p.emergencyPhone}</div>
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

  // Billing sub-view
  const renderBilling = () => {
    return (
      <Card className="animate-in fade-in duration-300">
        <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
          <div>
            <CardTitle>Invoicing & Payments</CardTitle>
            <CardDescription>Generate and monitor patient accounts</CardDescription>
          </div>
          <button
            onClick={() => setShowBillModal(true)}
            className="bg-medical text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-medical-hover flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Create Invoice
          </button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-muted-foreground">
              <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                <tr>
                  <th className="px-6 py-3">Invoice Number</th>
                  <th className="px-6 py-3">Patient</th>
                  <th className="px-6 py-3">Charges Details</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Payment status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-foreground">
                {bills.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-8 text-center text-muted-foreground">No invoices generated yet.</td>
                  </tr>
                ) : (
                  bills.map((bill) => (
                    <tr key={bill.id} className="hover:bg-accent/10">
                      <td className="px-6 py-4 font-mono font-semibold text-medical">{bill.billNumber}</td>
                      <td className="px-6 py-4">
                        <div className="font-semibold">{bill.patient.user.firstName} {bill.patient.user.lastName}</div>
                        <div className="text-xs text-muted-foreground">{bill.patient.patientId}</div>
                      </td>
                      <td className="px-6 py-4 text-xs max-w-xs truncate">{bill.description || 'Consultation and care'}</td>
                      <td className="px-6 py-4 text-xs">{new Date(bill.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 font-bold text-foreground">${bill.amount.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          bill.status === 'PAID' ? 'bg-green-100 text-green-800' :
                          bill.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {bill.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right flex justify-end gap-2">
                        {bill.status !== 'PAID' && (
                          <button
                            onClick={() => handleUpdateBillPayment(bill.id, 'PAID')}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs px-2.5 py-1 rounded"
                          >
                            Mark Paid
                          </button>
                        )}
                        {bill.status === 'PENDING' && (
                          <button
                            onClick={() => handleUpdateBillPayment(bill.id, 'PARTIAL')}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-2.5 py-1 rounded"
                          >
                            Partial
                          </button>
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

  // Main Return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Front Desk Dashboard</h1>
        <p className="text-muted-foreground">Welcome, HMS Receptionist {user?.lastName || 'Michael Brown'}</p>
      </div>

      {path === '/receptionist' && renderOverview()}
      {path === '/receptionist/check-in' && renderOverview() /* Check in shortcuts overview */}
      {path === '/receptionist/patients' && renderPatients()}
      {path === '/receptionist/billing' && renderBilling()}

      {/* Patient Register Modal */}
      {showPatientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg bg-card max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <CardHeader>
              <CardTitle>Register New Patient Account</CardTitle>
              <CardDescription>Generates clinical file and patient portal access credentials</CardDescription>
            </CardHeader>
            <form onSubmit={handleCreatePatient}>
              <CardContent className="space-y-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">First Name</label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.firstName}
                    onChange={(e) => setPatientForm({ ...patientForm, firstName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Last Name</label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.lastName}
                    onChange={(e) => setPatientForm({ ...patientForm, lastName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Email Address</label>
                  <input
                    type="email"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.email}
                    onChange={(e) => setPatientForm({ ...patientForm, email: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Portal Password</label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.password}
                    onChange={(e) => setPatientForm({ ...patientForm, password: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Age</label>
                  <input
                    type="number"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.age}
                    onChange={(e) => setPatientForm({ ...patientForm, age: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Gender</label>
                  <select
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.gender}
                    onChange={(e) => setPatientForm({ ...patientForm, gender: e.target.value })}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Blood Group</label>
                  <select
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.bloodGroup}
                    onChange={(e) => setPatientForm({ ...patientForm, bloodGroup: e.target.value })}
                  >
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Phone Number</label>
                  <input
                    type="text"
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.phone}
                    onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Emergency Contact</label>
                  <input
                    type="text"
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.emergencyContact}
                    onChange={(e) => setPatientForm({ ...patientForm, emergencyContact: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Emergency Phone</label>
                  <input
                    type="text"
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.emergencyPhone}
                    onChange={(e) => setPatientForm({ ...patientForm, emergencyPhone: e.target.value })}
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold">Residential Address</label>
                  <input
                    type="text"
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={patientForm.address}
                    onChange={(e) => setPatientForm({ ...patientForm, address: e.target.value })}
                  />
                </div>
              </CardContent>
              <div className="flex justify-end gap-3 p-4 border-t bg-accent/20">
                <button
                  type="button"
                  onClick={() => setShowPatientModal(false)}
                  className="px-4 py-2 border rounded text-sm font-semibold hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-medical text-white rounded text-sm font-semibold hover:bg-medical-hover"
                >
                  Register Patient
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Appointment Scheduler Modal */}
      {showApptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md bg-card">
            <CardHeader>
              <CardTitle>Schedule Consultation</CardTitle>
              <CardDescription>Assign patient to a doctor appointment slot</CardDescription>
            </CardHeader>
            <form onSubmit={handleCreateAppointment}>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Select Patient</label>
                  <select
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={apptForm.patientId}
                    onChange={(e) => setApptForm({ ...apptForm, patientId: e.target.value })}
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.user.firstName} {p.user.lastName} ({p.patientId})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Select Doctor</label>
                  <select
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={apptForm.doctorId}
                    onChange={(e) => setApptForm({ ...apptForm, doctorId: e.target.value })}
                  >
                    <option value="">-- Choose Doctor --</option>
                    {staff.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        Dr. {doc.user.lastName} ({doc.specialization})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Appointment Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={apptForm.date}
                    onChange={(e) => setApptForm({ ...apptForm, date: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Patient Symptoms (Optional)</label>
                  <textarea
                    rows="3"
                    className="w-full p-2 border rounded text-sm bg-background"
                    placeholder="Describe main symptom complaints"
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
                  Book Appointment
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Bed Assignment Modal */}
      {showBedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md bg-card">
            <CardHeader>
              <CardTitle>Ward Bed Allocation</CardTitle>
              <CardDescription>Assign an admitted patient to a ward room bed</CardDescription>
            </CardHeader>
            <form onSubmit={handleAssignBed}>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Select Admitted Patient</label>
                  <select
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={bedForm.patientId}
                    onChange={(e) => setBedForm({ ...bedForm, patientId: e.target.value })}
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.user.firstName} {p.user.lastName} ({p.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Select Available Bed</label>
                  <select
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={bedForm.bedId}
                    onChange={(e) => setBedForm({ ...bedForm, bedId: e.target.value })}
                  >
                    <option value="">-- Choose Bed --</option>
                    {beds
                      .filter((b) => b.status === 'AVAILABLE')
                      .map((bed) => (
                        <option key={bed.id} value={bed.id}>
                          {bed.ward} - {bed.bedNumber} ({bed.type})
                        </option>
                      ))}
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
                  Allocate Bed
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Bill creation Modal */}
      {showBillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md bg-card">
            <CardHeader>
              <CardTitle>Create Patient Invoice</CardTitle>
              <CardDescription>Generate bill charges for medical consultations/admission</CardDescription>
            </CardHeader>
            <form onSubmit={handleCreateBill}>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Select Patient</label>
                  <select
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={billForm.patientId}
                    onChange={(e) => setBillForm({ ...billForm, patientId: e.target.value })}
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.user.firstName} {p.user.lastName} ({p.patientId})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Invoice Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={billForm.amount}
                    onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Billing Details / Items</label>
                  <textarea
                    rows="3"
                    className="w-full p-2 border rounded text-sm bg-background"
                    placeholder="e.g. Consulting fees, Ward rent, Pharmacy drugs"
                    value={billForm.description}
                    onChange={(e) => setBillForm({ ...billForm, description: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Payment Status</label>
                  <select
                    className="w-full p-2 border rounded text-sm bg-background"
                    value={billForm.status}
                    onChange={(e) => setBillForm({ ...billForm, status: e.target.value })}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PAID">Paid</option>
                    <option value="PARTIAL">Partial</option>
                  </select>
                </div>
              </CardContent>
              <div className="flex justify-end gap-3 p-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowBillModal(false)}
                  className="px-4 py-2 border rounded text-sm font-semibold hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-medical text-white rounded text-sm font-semibold hover:bg-medical-hover"
                >
                  Generate Invoice
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
