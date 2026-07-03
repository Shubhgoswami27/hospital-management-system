import prisma from '../utils/prisma.js';

export async function getAllBeds(req, res) {
  try {
    const beds = await prisma.bed.findMany({
      include: {
        patient: {
          include: {
            user: {
              select: { firstName: true, lastName: true },
            },
          },
        },
      },
      orderBy: { bedNumber: 'asc' },
    });
    res.json(beds);
  } catch (error) {
    console.error('Get all beds error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createBed(req, res) {
  try {
    const { bedNumber, type, ward } = req.body;

    if (!bedNumber || !type || !ward) {
      return res.status(400).json({ message: 'bedNumber, type, and ward are required' });
    }

    const existingBed = await prisma.bed.findUnique({ where: { bedNumber } });
    if (existingBed) {
      return res.status(409).json({ message: 'Bed number already exists' });
    }

    const bed = await prisma.bed.create({
      data: {
        bedNumber,
        type,
        ward,
        status: 'AVAILABLE',
      },
    });

    // Broadcast real-time bed update
    const io = req.app.get('io');
    if (io) {
      io.emit('bed:statusChanged', bed);
    }

    res.status(201).json({ message: 'Bed created successfully', bed });
  } catch (error) {
    console.error('Create bed error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function assignBed(req, res) {
  try {
    const { id } = req.params; // Bed ID
    const { patientId } = req.body;

    if (!patientId) {
      return res.status(400).json({ message: 'patientId is required' });
    }

    const bed = await prisma.bed.findUnique({ where: { id } });
    if (!bed) {
      return res.status(404).json({ message: 'Bed not found' });
    }

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    // Assign bed and update patient status to ADMITTED
    const updatedBed = await prisma.$transaction(async (tx) => {
      // 1. Assign patient to the bed and set status to OCCUPIED
      const updated = await tx.bed.update({
        where: { id },
        data: {
          status: 'OCCUPIED',
          patientId,
        },
        include: {
          patient: {
            include: {
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
      });

      // 2. Set patient status to ADMITTED
      await tx.patient.update({
        where: { id: patientId },
        data: { status: 'ADMITTED' },
      });

      return updated;
    });

    // Broadcast real-time bed update
    const io = req.app.get('io');
    if (io) {
      io.emit('bed:statusChanged', updatedBed);
    }

    res.json({ message: 'Bed assigned successfully', bed: updatedBed });
  } catch (error) {
    console.error('Assign bed error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function releaseBed(req, res) {
  try {
    const { id } = req.params; // Bed ID

    const bed = await prisma.bed.findUnique({ where: { id } });
    if (!bed) {
      return res.status(404).json({ message: 'Bed not found' });
    }

    const patientId = bed.patientId;

    const updatedBed = await prisma.$transaction(async (tx) => {
      // 1. Set bed status back to AVAILABLE and patientId to null
      const updated = await tx.bed.update({
        where: { id },
        data: {
          status: 'AVAILABLE',
          patientId: null,
        },
        include: {
          patient: true,
        },
      });

      // 2. Set patient status to DISCHARGED
      if (patientId) {
        await tx.patient.update({
          where: { id: patientId },
          data: { status: 'DISCHARGED' },
        });
      }

      return updated;
    });

    // Broadcast real-time bed update
    const io = req.app.get('io');
    if (io) {
      io.emit('bed:statusChanged', updatedBed);
    }

    res.json({ message: 'Bed released successfully', bed: updatedBed });
  } catch (error) {
    console.error('Release bed error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateBedStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body; // AVAILABLE, OCCUPIED, RESERVED

    const bed = await prisma.bed.findUnique({ where: { id } });
    if (!bed) {
      return res.status(404).json({ message: 'Bed not found' });
    }

    const updatedBed = await prisma.bed.update({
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

    // Broadcast real-time bed update
    const io = req.app.get('io');
    if (io) {
      io.emit('bed:statusChanged', updatedBed);
    }

    res.json({ message: 'Bed status updated successfully', bed: updatedBed });
  } catch (error) {
    console.error('Update bed status error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}
