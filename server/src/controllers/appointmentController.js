import prisma from '../utils/prisma.js';
import PDFDocument from 'pdfkit';

export async function getAllAppointments(req, res) {
  try {
    const { role, id: userId } = req.user;

    let appointments;
    if (role === 'PATIENT') {
      const patient = await prisma.patient.findUnique({ where: { userId } });
      if (!patient) return res.status(404).json({ message: 'Patient profile not found' });

      appointments = await prisma.appointment.findMany({
        where: { patientId: patient.id },
        include: {
          doctor: {
            include: {
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
        orderBy: { date: 'asc' },
      });
    } else if (role === 'DOCTOR') {
      const doctor = await prisma.staff.findUnique({ where: { userId } });
      if (!doctor) return res.status(404).json({ message: 'Doctor profile not found' });

      appointments = await prisma.appointment.findMany({
        where: { doctorId: doctor.id },
        include: {
          patient: {
            include: {
              user: { select: { firstName: true, lastName: true, phone: true } },
            },
          },
        },
        orderBy: { date: 'asc' },
      });
    } else {
      // Admin/Receptionist sees all
      appointments = await prisma.appointment.findMany({
        include: {
          patient: {
            include: {
              user: { select: { firstName: true, lastName: true } },
            },
          },
          doctor: {
            include: {
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
        orderBy: { date: 'asc' },
      });
    }

    res.json(appointments);
  } catch (error) {
    console.error('Get all appointments error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createAppointment(req, res) {
  try {
    const { patientId, doctorId, date, symptoms } = req.body;

    if (!patientId || !doctorId || !date) {
      return res.status(400).json({ message: 'patientId, doctorId, and date are required' });
    }

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) return res.status(404).json({ message: 'Patient not found' });

    const doctor = await prisma.staff.findUnique({ where: { id: doctorId } });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    const appointment = await prisma.appointment.create({
      data: {
        patientId,
        doctorId,
        date: new Date(date),
        symptoms: symptoms || null,
        status: 'PENDING',
      },
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
        doctor: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    res.status(201).json({ message: 'Appointment booked successfully', appointment });
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateAppointment(req, res) {
  try {
    const { id } = req.params;
    const { status, diagnosis, prescription } = req.body; // status: PENDING, COMPLETED, CANCELLED

    const appointment = await prisma.appointment.findUnique({ where: { id } });
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(diagnosis !== undefined && { diagnosis }),
        ...(prescription !== undefined && { prescription }),
      },
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
        doctor: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    res.json({ message: 'Appointment updated successfully', appointment: updated });
  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function downloadReportPdf(req, res) {
  try {
    const { id } = req.params;
    const { role, id: userId } = req.user;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
        doctor: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    if (!appointment) {
      return res.status(404).json({ message: 'Report/Appointment not found' });
    }

    // Role check: Patients can only download their own reports
    if (role === 'PATIENT') {
      const patient = await prisma.patient.findUnique({ where: { userId } });
      if (!patient || appointment.patientId !== patient.id) {
        return res.status(403).json({ message: 'Access denied: You can only download your own reports' });
      }
    }

    if (appointment.status !== 'COMPLETED') {
      return res.status(400).json({ message: 'Report is not available yet (consultation not completed)' });
    }

    // Create PDF document
    const doc = new PDFDocument({ margin: 50 });

    // Set headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="medical-report-${appointment.id.substring(0, 8)}.pdf"`);

    doc.pipe(res);

    // Header styling
    doc.fillColor('#0ea5e9') // Medical blue
       .fontSize(22)
       .text('MEDICORE CLINICAL PORTAL', { align: 'left' });
    
    doc.fillColor('#64748b')
       .fontSize(10)
       .text('Official Visit Summary & Prescription Registry\nPhone: (555) 0100 | clinical@medicore.com', { align: 'left' });
    
    doc.moveDown(2);

    // Title
    doc.fillColor('#0f172a')
       .fontSize(18)
       .text('CONSULTATION & PATIENT REPORT', { align: 'center', underline: true });
    
    doc.moveDown(1.5);

    // Metadata Grid
    doc.fontSize(11).fillColor('#0f172a');
    
    const startX = 50;
    const col1X = 50;
    const col2X = 320;
    let currentY = doc.y;

    doc.text(`Patient Name: ${appointment.patient.user.firstName} ${appointment.patient.user.lastName}`, col1X, currentY);
    doc.text(`Consultation Date: ${new Date(appointment.date).toLocaleDateString()}`, col2X, currentY);
    
    currentY += 20;
    doc.text(`Patient ID: ${appointment.patient.patientId}`, col1X, currentY);
    doc.text(`Attending Physician: Dr. ${appointment.doctor.user.firstName} ${appointment.doctor.user.lastName}`, col2X, currentY);
    
    currentY += 20;
    doc.text(`Age / Gender: ${appointment.patient.age} / ${appointment.patient.gender}`, col1X, currentY);
    doc.text(`Specialization: ${appointment.doctor.specialization || 'General Medicine'}`, col2X, currentY);

    doc.moveDown(3);

    // Divider line
    doc.moveTo(startX, doc.y).lineTo(550, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(1.5);

    // Symptoms section
    doc.fontSize(13).fillColor('#0ea5e9').text('Symptom History', startX);
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#334155').text(appointment.symptoms || 'No symptoms recorded.', { width: 480 });
    doc.moveDown(1.5);

    // Diagnosis section
    doc.fontSize(13).fillColor('#0ea5e9').text('Clinical Diagnosis', startX);
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#dc2626').text(appointment.diagnosis || 'Undiagnosed / Routine Examination', { width: 480 });
    doc.font('Helvetica');
    doc.moveDown(2);

    // Prescription section
    doc.fontSize(13).fillColor('#0ea5e9').text('Rx - Prescription & Plan', startX);
    doc.moveDown(0.8);

    if (appointment.prescription) {
      const boxY = doc.y;
      
      // We calculate approximate height for the box based on text length
      const textHeight = doc.heightOfString(appointment.prescription, { width: 460 });
      const padding = 15;
      const boxHeight = textHeight + (padding * 2);

      doc.rect(startX, boxY, 500, boxHeight).fillColor('#f8fafc').fill();
      doc.rect(startX, boxY, 500, boxHeight).strokeColor('#e2e8f0').stroke();
      
      doc.fillColor('#0f172a').font('Courier').fontSize(10);
      doc.text(appointment.prescription, startX + padding, boxY + padding, { width: 460 });
    } else {
      doc.fontSize(10).fillColor('#64748b').text('No prescription instructions issued.', { width: 480 });
    }

    doc.moveDown(4);

    // Signature line
    doc.font('Helvetica').fontSize(10).fillColor('#475569');
    doc.text(`Electronically Signed and Verified:`, startX);
    doc.font('Helvetica-Bold').fillColor('#0f172a').text(`Dr. ${appointment.doctor.user.firstName} ${appointment.doctor.user.lastName}`, startX);
    doc.font('Helvetica').fontSize(8).fillColor('#94a3b8');
    doc.text('This is an official, electronically signed medical report generated by MediCore HMS.', startX, doc.y + 15, { align: 'center' });

    // End document
    doc.end();
  } catch (error) {
    console.error('Download report PDF error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}
