import prisma from '../utils/prisma.js';

export async function getAllCalls(req, res) {
  try {
    const calls = await prisma.nurseCall.findMany({
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(calls);
  } catch (error) {
    console.error('Get all nurse calls error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createCall(req, res) {
  try {
    const userId = req.user.id;

    // Find patient profile
    const patient = await prisma.patient.findUnique({
      where: { userId },
      include: {
        user: { select: { firstName: true, lastName: true } },
        beds: true,
      },
    });

    if (!patient) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }

    // Determine ward. If assigned a bed, use that ward. Otherwise "OPD" or default.
    const bed = patient.beds[0];
    const ward = bed ? bed.ward : 'General Ward';

    const nurseCall = await prisma.nurseCall.create({
      data: {
        patientId: patient.id,
        ward,
        status: 'PENDING',
      },
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    // Broadcast real-time call using Socket.io to NURSE room
    const io = req.app.get('io');
    if (io) {
      io.to('role:NURSE').emit('nurse:incomingCall', nurseCall);
      io.emit('nurse:callStatusChanged', nurseCall); // General update
    }

    res.status(201).json({ message: 'Nurse call registered', nurseCall });
  } catch (error) {
    console.error('Create nurse call error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateCallStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body; // PENDING, ACKNOWLEDGED, RESOLVED

    if (!status) {
      return res.status(400).json({ message: 'status is required' });
    }

    const call = await prisma.nurseCall.findUnique({ where: { id } });
    if (!call) {
      return res.status(404).json({ message: 'Nurse call record not found' });
    }

    const updatedCall = await prisma.nurseCall.update({
      where: { id },
      data: { status },
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    // Broadcast status change
    const io = req.app.get('io');
    if (io) {
      io.emit('nurse:callStatusChanged', updatedCall);
    }

    res.json({ message: 'Nurse call status updated', nurseCall: updatedCall });
  } catch (error) {
    console.error('Update nurse call status error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}
