import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.js';

export async function getAllStaff(req, res) {
  try {
    const staff = await prisma.staff.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
            isActive: true,
          },
        },
      },
      orderBy: { employeeId: 'asc' },
    });
    res.json(staff);
  } catch (error) {
    console.error('Get all staff error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createStaff(req, res) {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      phone,
      role, // DOCTOR, NURSE, RECEPTIONIST, ADMIN
      specialization,
      department,
      ward,
      shift,
    } = req.body;

    if (!email || !password || !firstName || !lastName || !role) {
      return res.status(400).json({
        message: 'Required fields: email, password, firstName, lastName, role',
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const rolePrefix = role.substring(0, 3).toUpperCase();
    const employeeId = `${rolePrefix}-${Math.floor(1000 + Math.random() * 9000)}`;

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase().trim(),
          password: hashedPassword,
          firstName,
          lastName,
          phone,
          role,
        },
      });

      const staff = await tx.staff.create({
        data: {
          userId: user.id,
          employeeId,
          specialization,
          department,
          ward,
          shift,
          isOnDuty: false,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
        },
      });

      return staff;
    });

    res.status(201).json({
      message: 'Staff registered successfully',
      staff: result,
    });
  } catch (error) {
    console.error('Create staff error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateStaff(req, res) {
  try {
    const { id } = req.params;
    const {
      firstName,
      lastName,
      phone,
      specialization,
      department,
      ward,
      shift,
      isOnDuty,
    } = req.body;

    const staff = await prisma.staff.findUnique({ where: { id } });
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    const updatedStaff = await prisma.$transaction(async (tx) => {
      if (firstName || lastName || phone !== undefined) {
        await tx.user.update({
          where: { id: staff.userId },
          data: {
            ...(firstName && { firstName }),
            ...(lastName && { lastName }),
            ...(phone !== undefined && { phone }),
          },
        });
      }

      return await tx.staff.update({
        where: { id },
        data: {
          ...(specialization !== undefined && { specialization }),
          ...(department !== undefined && { department }),
          ...(ward !== undefined && { ward }),
          ...(shift !== undefined && { shift }),
          ...(isOnDuty !== undefined && { isOnDuty }),
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
        },
      });
    });

    res.json({
      message: 'Staff details updated successfully',
      staff: updatedStaff,
    });
  } catch (error) {
    console.error('Update staff error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function toggleDuty(req, res) {
  try {
    const { id } = req.params;

    const staff = await prisma.staff.findUnique({ where: { id } });
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    const updated = await prisma.staff.update({
      where: { id },
      data: { isOnDuty: !staff.isOnDuty },
      include: {
        user: {
          select: { firstName: true, lastName: true },
        },
      },
    });

    res.json({
      message: `Staff is now ${updated.isOnDuty ? 'On Duty' : 'Off Duty'}`,
      staff: updated,
    });
  } catch (error) {
    console.error('Toggle staff duty error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}
