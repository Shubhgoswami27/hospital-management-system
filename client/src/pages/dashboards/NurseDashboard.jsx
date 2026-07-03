import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Bell,
  Bed,
  Users,
  HeartPulse,
  Volume2,
  CheckCircle,
  Clock,
  CheckCircle2,
  HelpCircle,
  Settings
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export default function NurseDashboard() {
  const location = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const path = location.pathname;

  // Local State
  const [calls, setCalls] = useState([]);
  const [beds, setBeds] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  const socketRef = useRef(null);

  // Load backend data
  const loadData = async () => {
    try {
      setLoading(true);
      const [cData, bData, pData] = await Promise.all([
        api.getNurseCalls(),
        api.getBeds(),
        api.getPatients()
      ]);
      setCalls(cData);
      setBeds(bData);
      setPatients(pData);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Socket Connection Setup
  useEffect(() => {
    loadData();

    // Initialize socket connection
    const socket = io(SOCKET_URL, {
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Nurse dashboard connected to socket server');
      // Join Nurse Room
      socket.emit('join:role', { role: 'NURSE', userId: user?.id });
    });

    // Real-time call alert
    socket.on('nurse:incomingCall', (call) => {
      setCalls((prev) => {
        // Prevent duplicate calls
        if (prev.some((c) => c.id === call.id)) return prev;
        return [call, ...prev];
      });

      // Show toast alert
      toast({
        title: '🔴 EMERGENCY CALL',
        description: `Call from ${call.patient.user.firstName} ${call.patient.user.lastName} in ${call.ward}`,
        variant: 'destructive',
        duration: 8000,
      });

      // Attempt to play notification sound
      try {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-84.wav');
        audio.volume = 0.5;
        audio.play().catch(() => {});
      } catch (err) {
        // Ignore audio errors
      }
    });

    // Real-time call status update
    socket.on('nurse:callStatusChanged', (updatedCall) => {
      setCalls((prev) =>
        prev.map((c) => (c.id === updatedCall.id ? updatedCall : c))
      );
    });

    // Real-time bed status update
    socket.on('bed:statusChanged', (updatedBed) => {
      setBeds((prev) =>
        prev.map((b) => (b.id === updatedBed.id ? updatedBed : b))
      );
    });

    return () => {
      if (socket) socket.disconnect();
    };
  }, [user]);

  // Acknowledge Call
  const handleAcknowledgeCall = async (id) => {
    try {
      await api.updateNurseCallStatus(id, 'ACKNOWLEDGED');
      toast({ title: 'Acknowledged', description: 'Call status updated to Acknowledged' });
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to update call status', variant: 'destructive' });
    }
  };

  // Resolve Call
  const handleResolveCall = async (id) => {
    try {
      await api.updateNurseCallStatus(id, 'RESOLVED');
      toast({ title: 'Resolved', description: 'Call resolved and closed' });
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to resolve call', variant: 'destructive' });
    }
  };

  // Release Bed
  const handleReleaseBed = async (id) => {
    try {
      await api.releaseBed(id);
      toast({ title: 'Released', description: 'Patient released from bed' });
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to release bed', variant: 'destructive' });
    }
  };

  // Update Bed Status
  const handleUpdateBedStatus = async (id, status) => {
    try {
      await api.updateBedStatus(id, status);
      toast({ title: 'Success', description: 'Bed status updated' });
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to update bed status', variant: 'destructive' });
    }
  };

  // Filter lists
  const activeCalls = calls.filter((c) => c.status !== 'RESOLVED');
  const criticalPatients = patients.filter((p) => p.status === 'CRITICAL');
  const assignedWard = user?.staffProfile?.ward || 'Ward A';
  const wardBeds = beds.filter((b) => b.ward === assignedWard);

  // Overview / Calls view
  const renderOverview = () => {
    const nurseStats = [
      { label: 'Active Nurse Calls', value: activeCalls.length, icon: Bell, color: activeCalls.length > 0 ? 'text-red-500 bg-red-50 animate-pulse dark:bg-red-950/40' : 'text-gray-500 bg-gray-50 dark:bg-gray-950/40' },
      { label: 'Ward Beds', value: wardBeds.length, icon: Bed, color: 'text-green-500 bg-green-50 dark:bg-green-950/40' },
      { label: 'Critical In Ward', value: criticalPatients.length, icon: HeartPulse, color: 'text-orange-500 bg-orange-50 dark:bg-orange-950/40' },
      { label: 'Ward Station', value: assignedWard, icon: Settings, color: 'text-purple-500 bg-purple-50 dark:bg-purple-950/40' },
    ];

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {nurseStats.map((stat, idx) => (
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

        {/* Live Calls Board */}
        <Card className="border-red-200 dark:border-red-950">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-red-50/10 pb-3">
            <div className="flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-red-500 animate-pulse" />
              <div>
                <CardTitle className="text-md">Live Nurse Calling Board</CardTitle>
                <CardDescription>Real-time emergency signals from patient rooms</CardDescription>
              </div>
            </div>
            <span className="bg-red-600 text-white font-bold text-xs px-2.5 py-1 rounded-full">
              {activeCalls.length} Pending Call(s)
            </span>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-muted-foreground">
                <thead className="text-xs uppercase bg-accent/40 text-foreground border-b">
                  <tr>
                    <th className="px-6 py-3">Room / Ward</th>
                    <th className="px-6 py-3">Patient</th>
                    <th className="px-6 py-3">Received</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Emergency Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-foreground">
                  {activeCalls.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-8 text-center text-muted-foreground">
                        <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
                        No active calls. All patients are comfortable.
                      </td>
                    </tr>
                  ) : (
                    activeCalls.map((call) => (
                      <tr key={call.id} className={`hover:bg-accent/10 ${call.status === 'PENDING' ? 'bg-red-500/5' : ''}`}>
                        <td className="px-6 py-4 font-bold text-red-600">{call.ward}</td>
                        <td className="px-6 py-4 font-semibold">{call.patient.user.firstName} {call.patient.user.lastName}</td>
                        <td className="px-6 py-4 text-xs">{new Date(call.createdAt).toLocaleTimeString()}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            call.status === 'PENDING' ? 'bg-red-100 text-red-800 animate-pulse' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {call.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right flex justify-end gap-2">
                          {call.status === 'PENDING' && (
                            <button
                              onClick={() => handleAcknowledgeCall(call.id)}
                              className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3 py-1.5 rounded"
                            >
                              Acknowledge
                            </button>
                          )}
                          <button
                            onClick={() => handleResolveCall(call.id)}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded"
                          >
                            Resolve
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
      </div>
    );
  };

  // Patients sub-view
  const renderPatients = () => {
    return (
      <Card className="animate-in fade-in duration-300">
        <CardHeader>
          <CardTitle>Ward Patients</CardTitle>
          <CardDescription>Patients currently admitted in {assignedWard}</CardDescription>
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
                </tr>
              </thead>
              <tbody className="divide-y text-foreground">
                {patients.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-muted-foreground">No patients checked into HMS.</td>
                  </tr>
                ) : (
                  patients.map((p) => (
                    <tr key={p.id} className="hover:bg-accent/10">
                      <td className="px-6 py-4 font-semibold text-medical">{p.patientId}</td>
                      <td className="px-6 py-4">{p.user.firstName} {p.user.lastName}</td>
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

  // Beds sub-view
  const renderBeds = () => {
    return (
      <Card className="animate-in fade-in duration-300">
        <CardHeader>
          <CardTitle>{assignedWard} Bed Management</CardTitle>
          <CardDescription>Monitor occupancy and release discharged patients</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 p-6">
          {wardBeds.length === 0 ? (
            <div className="col-span-full py-8 text-center text-muted-foreground">No beds allocated to {assignedWard}.</div>
          ) : (
            wardBeds.map((bed) => (
              <div
                key={bed.id}
                className={`p-4 rounded-lg border text-sm flex flex-col justify-between h-32 transition-all hover:shadow-sm ${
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
                <div className="text-xs text-muted-foreground mt-2">
                  <div className="font-semibold text-foreground">{bed.type}</div>
                  {bed.patient && (
                    <div className="font-medium text-foreground truncate mt-1">
                      {bed.patient.user.firstName} {bed.patient.user.lastName}
                    </div>
                  )}
                </div>
                {bed.status === 'OCCUPIED' && (
                  <button
                    onClick={() => handleReleaseBed(bed.id)}
                    className="mt-3 text-[10px] text-red-600 hover:underline text-left font-semibold"
                  >
                    Release Bed
                  </button>
                )}
                {bed.status === 'AVAILABLE' && (
                  <button
                    onClick={() => handleUpdateBedStatus(bed.id, 'RESERVED')}
                    className="mt-3 text-[10px] text-amber-600 hover:underline text-left font-semibold"
                  >
                    Mark Reserved
                  </button>
                )}
                {bed.status === 'RESERVED' && (
                  <button
                    onClick={() => handleUpdateBedStatus(bed.id, 'AVAILABLE')}
                    className="mt-3 text-[10px] text-green-600 hover:underline text-left font-semibold"
                  >
                    Mark Available
                  </button>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    );
  };

  // Router main render
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Nurse Care Station</h1>
        <p className="text-muted-foreground">Welcome, Nurse {user?.lastName || 'Emily Johnson'} • {assignedWard} Duty</p>
      </div>

      {path === '/nurse' && renderOverview()}
      {path === '/nurse/patients' && renderPatients()}
      {path === '/nurse/beds' && renderBeds()}
      {path === '/nurse/calls' && renderOverview() /* Calls uses calling board */}
    </div>
  );
}
