import prisma from '../utils/prisma.js';

export async function getStats(req, res) {
  try {
    const totalPatients = await prisma.patient.count();
    const availableBeds = await prisma.bed.count({
      where: { status: 'AVAILABLE' },
    });
    const staffOnDuty = await prisma.staff.count({
      where: { isOnDuty: true },
    });

    // Sum of paid bills today
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const paidBillsToday = await prisma.bill.findMany({
      where: {
        status: 'PAID',
        date: {
          gte: startOfToday,
        },
      },
      select: {
        amount: true,
      },
    });

    const revenueToday = paidBillsToday.reduce((sum, bill) => sum + bill.amount, 0);

    res.json({
      totalPatients,
      availableBeds,
      staffOnDuty,
      revenueToday,
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getAlerts(req, res) {
  try {
    // Critical patients (status === 'CRITICAL')
    const criticalPatients = await prisma.patient.findMany({
      where: { status: 'CRITICAL' },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // Pending nurse calls
    const pendingCalls = await prisma.nurseCall.findMany({
      where: { status: 'PENDING' },
      include: {
        patient: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    const alerts = [
      ...criticalPatients.map((p) => ({
        type: 'CRITICAL_PATIENT',
        message: `Patient ${p.user.firstName} ${p.user.lastName} is in CRITICAL status.`,
        patientId: p.id,
        createdAt: p.updatedAt,
      })),
      ...pendingCalls.map((c) => ({
        type: 'NURSE_CALL',
        message: `Emergency Call from ${c.patient.user.firstName} ${c.patient.user.lastName} in ${c.ward}`,
        callId: c.id,
        createdAt: c.createdAt,
      })),
    ];

    // Sort by newest
    alerts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json(alerts);
  } catch (error) {
    console.error('Get admin alerts error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getRecentActivity(req, res) {
  try {
    const appointments = await prisma.appointment.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        patient: {
          include: {
            user: {
              select: { firstName: true, lastName: true },
            },
          },
        },
        doctor: {
          include: {
            user: {
              select: { firstName: true, lastName: true },
            },
          },
        },
      },
    });

    const activities = appointments.map((app) => ({
      id: app.id,
      type: 'APPOINTMENT',
      message: `Appointment scheduled for ${app.patient.user.firstName} with Dr. ${app.doctor.user.lastName}`,
      time: app.createdAt,
    }));

    res.json(activities);
  } catch (error) {
    console.error('Get recent activity error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}
