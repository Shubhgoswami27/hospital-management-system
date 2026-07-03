import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.js';

export async function getAllPatients(req, res) {
  try {
    const patients = await prisma.patient.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            isActive: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(patients);
  } catch (error) {
    console.error('Get all patients error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getPatientById(req, res) {
  try {
    const { id } = req.params;
    const patient = await prisma.patient.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            isActive: true,
          },
        },
        beds: true,
        bills: { orderBy: { date: 'desc' } },
        appointments: {
          include: {
            doctor: {
              include: {
                user: { select: { firstName: true, lastName: true } },
              },
            },
          },
          orderBy: { date: 'desc' },
        },
      },
    });

    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    res.json(patient);
  } catch (error) {
    console.error('Get patient by ID error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createPatient(req, res) {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      phone,
      age,
      gender,
      bloodGroup,
      emergencyContact,
      emergencyPhone,
      address,
      status,
    } = req.body;

    if (!email || !password || !firstName || !lastName || !age || !gender) {
      return res.status(400).json({
        message: 'Required fields: email, password, firstName, lastName, age, gender',
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const patientId = `PAT-${Math.floor(1000 + Math.random() * 9000)}`;

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase().trim(),
          password: hashedPassword,
          firstName,
          lastName,
          phone,
          role: 'PATIENT',
        },
      });

      const patient = await tx.patient.create({
        data: {
          userId: user.id,
          patientId,
          age: parseInt(age, 10),
          gender,
          bloodGroup,
          emergencyContact,
          emergencyPhone,
          address,
          status: status || 'OPD',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
        },
      });

      return patient;
    });

    res.status(201).json({
      message: 'Patient registered successfully',
      patient: result,
    });
  } catch (error) {
    console.error('Create patient error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updatePatient(req, res) {
  try {
    const { id } = req.params;
    const {
      firstName,
      lastName,
      phone,
      age,
      gender,
      bloodGroup,
      emergencyContact,
      emergencyPhone,
      address,
      status,
    } = req.body;

    const patient = await prisma.patient.findUnique({ where: { id } });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const updatedPatient = await prisma.$transaction(async (tx) => {
      if (firstName || lastName || phone !== undefined) {
        await tx.user.update({
          where: { id: patient.userId },
          data: {
            ...(firstName && { firstName }),
            ...(lastName && { lastName }),
            ...(phone !== undefined && { phone }),
          },
        });
      }

      return await tx.patient.update({
        where: { id },
        data: {
          ...(age && { age: parseInt(age, 10) }),
          ...(gender && { gender }),
          ...(bloodGroup !== undefined && { bloodGroup }),
          ...(emergencyContact !== undefined && { emergencyContact }),
          ...(emergencyPhone !== undefined && { emergencyPhone }),
          ...(address !== undefined && { address }),
          ...(status && { status }),
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
        },
      });
    });

    res.json({
      message: 'Patient profile updated successfully',
      patient: updatedPatient,
    });
  } catch (error) {
    console.error('Update patient error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}
