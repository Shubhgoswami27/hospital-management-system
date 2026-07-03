import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_PASSWORD = 'password123';

const seedUsers = [
  {
    email: 'admin@hospital.com',
    firstName: 'System',
    lastName: 'Admin',
    role: 'ADMIN',
    phone: '555-0100',
  },
  {
    email: 'doctor@hospital.com',
    firstName: 'Sarah',
    lastName: 'Chen',
    role: 'DOCTOR',
    phone: '555-0101',
    staff: {
      employeeId: 'DOC-001',
      specialization: 'Cardiology',
      department: 'Cardiology',
      ward: 'Ward B',
      shift: 'Morning',
      isOnDuty: true,
    },
  },
  {
    email: 'nurse@hospital.com',
    firstName: 'Emily',
    lastName: 'Johnson',
    role: 'NURSE',
    phone: '555-0102',
    staff: {
      employeeId: 'NUR-001',
      department: 'General Ward',
      ward: 'Ward A',
      shift: 'Morning',
      isOnDuty: true,
    },
  },
  {
    email: 'reception@hospital.com',
    firstName: 'Michael',
    lastName: 'Brown',
    role: 'RECEPTIONIST',
    phone: '555-0103',
    staff: {
      employeeId: 'REC-001',
      department: 'Front Desk',
      isOnDuty: true,
    },
  },
  {
    email: 'patient@hospital.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'PATIENT',
    phone: '555-0104',
    patient: {
      patientId: 'PAT-001',
      age: 35,
      gender: 'Male',
      bloodGroup: 'O+',
      emergencyContact: 'Jane Doe',
      emergencyPhone: '555-0105',
      status: 'ADMITTED',
      address: '123 Main St, Springfield',
    },
  },
];

async function main() {
  console.log('Seeding SQLite database...');

  const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 12);

  // Clear existing database
  await prisma.appointment.deleteMany({});
  await prisma.nurseCall.deleteMany({});
  await prisma.bill.deleteMany({});
  await prisma.bed.deleteMany({});
  await prisma.staff.deleteMany({});
  await prisma.patient.deleteMany({});
  await prisma.user.deleteMany({});

  const createdUsers = {};

  for (const userData of seedUsers) {
    const { staff, patient, ...userFields } = userData;

    const user = await prisma.user.create({
      data: {
        ...userFields,
        password: hashedPassword,
        ...(staff && {
          staffProfile: { create: staff },
        }),
        ...(patient && {
          patientProfile: { create: patient },
        }),
      },
      include: {
        staffProfile: true,
        patientProfile: true,
      },
    });

    createdUsers[user.role] = user;
    console.log(`  Created user: ${user.email} (${user.role})`);
  }

  const patientProfile = createdUsers['PATIENT'].patientProfile;
  const doctorProfile = createdUsers['DOCTOR'].staffProfile;

  // Seed Beds
  console.log('Seeding beds...');
  const bedsData = [
    { bedNumber: 'Bed-101', type: 'General Ward', ward: 'Ward A', status: 'OCCUPIED', patientId: patientProfile.id },
    { bedNumber: 'Bed-102', type: 'General Ward', ward: 'Ward A', status: 'AVAILABLE' },
    { bedNumber: 'Bed-103', type: 'General Ward', ward: 'Ward A', status: 'AVAILABLE' },
    { bedNumber: 'Bed-201', type: 'ICU', ward: 'Ward B', status: 'AVAILABLE' },
    { bedNumber: 'Bed-202', type: 'ICU', ward: 'Ward B', status: 'AVAILABLE' },
    { bedNumber: 'Bed-301', type: 'Private Room', ward: 'Ward C', status: 'RESERVED' },
    { bedNumber: 'Bed-302', type: 'Private Room', ward: 'Ward C', status: 'AVAILABLE' },
  ];

  for (const bed of bedsData) {
    await prisma.bed.create({ data: bed });
  }

  // Seed Bills
  console.log('Seeding bills...');
  const billsData = [
    {
      billNumber: 'BILL-1001',
      patientId: patientProfile.id,
      amount: 150.00,
      status: 'PAID',
      description: 'Initial consultation, general checkup fee, and OTC medications.',
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
    },
    {
      billNumber: 'BILL-1002',
      patientId: patientProfile.id,
      amount: 450.00,
      status: 'PENDING',
      description: 'Admission charges, bed rent for Ward A, and laboratory diagnostic reports.',
      date: new Date(),
    },
  ];

  for (const bill of billsData) {
    await prisma.bill.create({ data: bill });
  }

  // Seed Appointments
  console.log('Seeding appointments...');
  const appointmentsData = [
    {
      patientId: patientProfile.id,
      doctorId: doctorProfile.id,
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      status: 'COMPLETED',
      symptoms: 'Experiencing dry cough, mild chest tightness, and low-grade fever.',
      diagnosis: 'Mild Bronchitis',
      prescription: 'Amoxicillin 500mg (3x daily for 7 days), Paracetamol 650mg (as needed for fever). Rest and hydrate.',
    },
    {
      patientId: patientProfile.id,
      doctorId: doctorProfile.id,
      date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // tomorrow
      status: 'PENDING',
      symptoms: 'Follow-up check to monitor lung congestion progress.',
    },
  ];

  for (const app of appointmentsData) {
    await prisma.appointment.create({ data: app });
  }

  // Seed Nurse Calls
  console.log('Seeding nurse calls...');
  await prisma.nurseCall.create({
    data: {
      patientId: patientProfile.id,
      ward: 'Ward A',
      status: 'PENDING',
      createdAt: new Date(),
    },
  });

  console.log('\nSeed completed successfully!');
  console.log(`Default password for all users: ${DEFAULT_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
