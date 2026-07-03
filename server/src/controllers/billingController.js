import prisma from '../utils/prisma.js';
import PDFDocument from 'pdfkit';

export async function getAllBills(req, res) {
  try {
    const { role, id: userId } = req.user;

    let bills;
    if (role === 'PATIENT') {
      // Find patient profile first
      const patient = await prisma.patient.findUnique({
        where: { userId },
      });

      if (!patient) {
        return res.status(404).json({ message: 'Patient profile not found' });
      }

      bills = await prisma.bill.findMany({
        where: { patientId: patient.id },
        include: {
          patient: {
            include: {
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
        orderBy: { date: 'desc' },
      });
    } else {
      // Admin/Receptionist can see all
      bills = await prisma.bill.findMany({
        include: {
          patient: {
            include: {
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
        orderBy: { date: 'desc' },
      });
    }

    res.json(bills);
  } catch (error) {
    console.error('Get all bills error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createBill(req, res) {
  try {
    const { patientId, amount, description, status } = req.body;

    if (!patientId || amount === undefined) {
      return res.status(400).json({ message: 'patientId and amount are required' });
    }

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const billNumber = `BILL-${Math.floor(10000 + Math.random() * 90000)}`;

    const bill = await prisma.bill.create({
      data: {
        billNumber,
        patientId,
        amount: parseFloat(amount),
        description: description || null,
        status: status || 'PENDING',
      },
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    res.status(201).json({ message: 'Bill generated successfully', bill });
  } catch (error) {
    console.error('Create bill error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateBillStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body; // PAID, PENDING, PARTIAL

    if (!status) {
      return res.status(400).json({ message: 'status is required' });
    }

    const bill = await prisma.bill.findUnique({ where: { id } });
    if (!bill) {
      return res.status(404).json({ message: 'Bill not found' });
    }

    const updatedBill = await prisma.bill.update({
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

    res.json({ message: 'Bill status updated successfully', bill: updatedBill });
  } catch (error) {
    console.error('Update bill status error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function downloadBillPdf(req, res) {
  try {
    const { id } = req.params;
    const { role, id: userId } = req.user;

    const bill = await prisma.bill.findUnique({
      where: { id },
      include: {
        patient: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    if (!bill) {
      return res.status(404).json({ message: 'Bill not found' });
    }

    // Role check: Patients can only download their own bills
    if (role === 'PATIENT') {
      const patient = await prisma.patient.findUnique({ where: { userId } });
      if (!patient || bill.patientId !== patient.id) {
        return res.status(403).json({ message: 'Access denied: You can only download your own invoices' });
      }
    }

    // Create PDF document
    const doc = new PDFDocument({ margin: 50 });

    // Set headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${bill.billNumber}.pdf"`);

    doc.pipe(res);

    // Header styling
    doc.fillColor('#0ea5e9') // Medical/blue color
       .fontSize(22)
       .text('MEDICORE HMS', { align: 'left' });
    
    doc.fillColor('#64748b')
       .fontSize(10)
       .text('123 Health Science Parkway, Suite 500\nPhone: (555) 0100 | support@medicore.com', { align: 'left' });
    
    doc.moveDown(2);

    // Title / Invoice banner
    doc.fillColor('#0f172a')
       .fontSize(18)
       .text('OFFICIAL INVOICE STATEMENT', { align: 'center', underline: true });
    
    doc.moveDown(1.5);

    // Patient & Bill details grid layout
    doc.fontSize(11).fillColor('#0f172a');
    
    const startX = 50;
    const col1X = 50;
    const col2X = 320;
    let currentY = doc.y;

    doc.text(`Invoice Number: ${bill.billNumber}`, col1X, currentY);
    doc.text(`Date of Issue: ${new Date(bill.date).toLocaleDateString()}`, col2X, currentY);
    
    currentY += 20;
    doc.text(`Patient ID: ${bill.patient.patientId}`, col1X, currentY);
    doc.text(`Patient Name: ${bill.patient.user.firstName} ${bill.patient.user.lastName}`, col2X, currentY);
    
    currentY += 20;
    doc.text(`Age / Gender: ${bill.patient.age} / ${bill.patient.gender}`, col1X, currentY);
    doc.text(`Blood Group: ${bill.patient.bloodGroup || 'N/A'}`, col2X, currentY);

    doc.moveDown(3);

    // Divider line
    doc.moveTo(startX, doc.y).lineTo(550, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(1.5);

    // Charges details
    doc.fontSize(14).fillColor('#0ea5e9').text('Charges Breakdown', startX);
    doc.moveDown(0.8);

    doc.fontSize(11).fillColor('#334155');
    doc.text('Description of Medical Services:', startX);
    doc.fontSize(10).fillColor('#475569');
    doc.text(bill.description || 'Clinical consultation and routine checkup fee.', startX + 10, doc.y + 5, { width: 480 });

    doc.moveDown(2.5);

    // Invoice Summary Box
    const boxY = doc.y;
    doc.rect(startX, boxY, 500, 70).fillColor('#f8fafc').fill();
    
    // Draw text inside box
    doc.fillColor('#0f172a').fontSize(11);
    doc.text('Invoice Summary', startX + 15, boxY + 12);
    
    doc.fontSize(14).font('Helvetica-Bold');
    doc.text(`Total Amount Due: $${bill.amount.toFixed(2)}`, startX + 15, boxY + 32);
    
    // Status text colors
    const isPaid = bill.status === 'PAID';
    doc.fillColor(isPaid ? '#16a34a' : '#d97706'); // Green or Amber
    doc.font('Helvetica-Bold').fontSize(12).text(`Payment Status: ${bill.status.toUpperCase()}`, 300, boxY + 34, { width: 230, align: 'right' });

    doc.moveDown(4);

    // Reset font
    doc.font('Helvetica').fontSize(9).fillColor('#94a3b8');
    doc.text('Thank you for choosing MediCore HMS. For any billing queries, contact the finance desk.', startX, doc.y, { align: 'center' });

    // End of PDF
    doc.end();
  } catch (error) {
    console.error('Download bill PDF error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}
