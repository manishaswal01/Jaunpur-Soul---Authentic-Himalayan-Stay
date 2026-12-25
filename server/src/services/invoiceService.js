const PDFDocument = require('pdfkit');
const prisma = require('../config/prisma');

async function generateInvoicePdfBuffer(invoiceId) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      roomBooking: { include: { room: { include: { category: true } } } },
      trekBooking: { include: { trek: true, trekDate: true } },
    },
  });

  if (!invoice) throw new Error('Invoice not found');
  const settings = (await prisma.businessSettings.findUnique({ where: { id: 'default' } })) || {};

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Banner
    doc.rect(0, 0, doc.page.width, 110).fill('#1F3A2E');
    doc.fillColor('#FAF7F2').fontSize(24).font('Helvetica-Bold').text(settings.businessName || 'JAUNPUR SOUL', 50, 32);
    doc.fillColor('#C5A059').fontSize(10).font('Helvetica').text(settings.tagline || 'Experience the Soul of the Himalayas.', 50, 62);
    doc.fillColor('#FAF7F2').fontSize(9).text(settings.address || 'Miriyagaon, Nainbagh, Jaunpur, Tehri Garhwal, Uttarakhand', 50, 78);
    doc.text(`Phone: ${settings.contactPhone || '+91 9410505636'}  |  GSTIN: ${settings.gstNumber || 'N/A'}`, 50, 91);

    doc.fillColor('#FAF7F2').fontSize(18).font('Helvetica-Bold').text('TAX INVOICE', 400, 38, { align: 'right' });
    doc.fontSize(10).font('Helvetica').text(invoice.invoiceNumber, 400, 62, { align: 'right' });
    doc.text(`Date: ${new Date(invoice.issuedAt).toLocaleDateString('en-IN')}`, 400, 76, { align: 'right' });

    // Customer & Booking Info
    doc.fillColor('#1C1C1C').fontSize(11).font('Helvetica-Bold').text('Billed To:', 50, 135);
    doc.font('Helvetica').fontSize(10).text(invoice.customerName, 50, 152);
    doc.text(invoice.customerEmail, 50, 166);
    doc.text(invoice.customerPhone, 50, 180);

    const bookingRef = invoice.roomBooking?.bookingCode || invoice.trekBooking?.bookingCode || 'N/A';
    doc.font('Helvetica-Bold').text('Booking Details:', 330, 135);
    doc.font('Helvetica').text(`Booking ID: ${bookingRef}`, 330, 152);
    doc.text(`Payment Status: ${invoice.status}`, 330, 166);
    if (invoice.roomBooking) {
      doc.text(`Check-in: ${new Date(invoice.roomBooking.checkInDate).toDateString()}`, 330, 180);
      doc.text(`Check-out: ${new Date(invoice.roomBooking.checkOutDate).toDateString()}`, 330, 194);
    } else if (invoice.trekBooking) {
      doc.text(`Trek Date: ${new Date(invoice.trekBooking.trekDate.startDate).toDateString()}`, 330, 180);
      doc.text(`Participants: ${invoice.trekBooking.participantCount}`, 330, 194);
    }

    // Table Header
    const tableTop = 235;
    doc.rect(50, tableTop, 495, 26).fill('#F3EFE6');
    doc.fillColor('#1F3A2E').font('Helvetica-Bold').fontSize(10);
    doc.text('Description', 60, tableTop + 8);
    doc.text('Qty / Nights', 310, tableTop + 8, { width: 80, align: 'right' });
    doc.text('Amount (INR)', 410, tableTop + 8, { width: 125, align: 'right' });

    // Line Item
    const rowY = tableTop + 36;
    doc.fillColor('#1C1C1C').font('Helvetica').fontSize(10);
    if (invoice.roomBooking) {
      doc.text(
        `${invoice.roomBooking.room.name} (${invoice.roomBooking.room.category?.name || 'Homestay'})`,
        60,
        rowY,
        { width: 240 }
      );
      doc.text(`${invoice.roomBooking.nights} Night(s)`, 310, rowY, { width: 80, align: 'right' });
    } else if (invoice.trekBooking) {
      doc.text(`${invoice.trekBooking.trek.name} — Guided Trekking Package`, 60, rowY, { width: 240 });
      doc.text(`${invoice.trekBooking.participantCount} Person(s)`, 310, rowY, { width: 80, align: 'right' });
    }
    doc.text(`Rs. ${Number(invoice.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 410, rowY, {
      width: 125,
      align: 'right',
    });

    // Totals
    const summaryY = rowY + 50;
    doc.moveTo(50, summaryY - 12).lineTo(545, summaryY - 12).stroke('#E5DFD3');

    doc.font('Helvetica').text('Subtotal:', 330, summaryY, { width: 90, align: 'right' });
    doc.text(`Rs. ${Number(invoice.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 430, summaryY, {
      width: 105,
      align: 'right',
    });

    doc.text(`GST (${Number(invoice.taxRate)}%):`, 330, summaryY + 18, { width: 90, align: 'right' });
    doc.text(`Rs. ${Number(invoice.taxAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 430, summaryY + 18, {
      width: 105,
      align: 'right',
    });

    doc.rect(320, summaryY + 38, 225, 28).fill('#1F3A2E');
    doc.fillColor('#FAF7F2').font('Helvetica-Bold').fontSize(11);
    doc.text('Total Amount:', 330, summaryY + 46, { width: 90, align: 'right' });
    doc.text(`Rs. ${Number(invoice.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 430, summaryY + 46, {
      width: 105,
      align: 'right',
    });

    doc.fillColor('#1C1C1C').font('Helvetica').fontSize(10);
    doc.text(`Amount Paid: Rs. ${Number(invoice.paidAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 330, summaryY + 78, {
      width: 205,
      align: 'right',
    });
    const balance = Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount));
    doc.text(`Balance Due: Rs. ${balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 330, summaryY + 94, {
      width: 205,
      align: 'right',
    });

    // Policies & Footer
    doc.fillColor('#555555').fontSize(8.5).text('Cancellation & Hospitality Policy:', 50, 670);
    doc.text(settings.cancellationPolicy || 'Standard Jaunpur Soul cancellation policy applies.', 50, 683, { width: 495 });
    doc.fillColor('#1F3A2E').fontSize(9).font('Helvetica-Bold').text('Thank you for choosing JAUNPUR SOUL — Experience the Soul of the Himalayas.', 50, 740, { align: 'center', width: 495 });

    doc.end();
  });
}

async function generateFinancialReportPdfBuffer(summary) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.rect(0, 0, doc.page.width, 90).fill('#1F3A2E');
    doc.fillColor('#FAF7F2').fontSize(20).font('Helvetica-Bold').text('JAUNPUR SOUL — FINANCIAL REPORT', 50, 30);
    doc.fillColor('#C5A059').fontSize(10).font('Helvetica').text(`Generated on ${new Date().toLocaleString('en-IN')}`, 50, 58);

    doc.fillColor('#1C1C1C').fontSize(13).font('Helvetica-Bold').text('Executive Summary', 50, 120);
    const rows = [
      ['Total Confirmed Revenue', `Rs. ${summary.totalRevenue.toLocaleString('en-IN')}`],
      ['Homestay Revenue', `Rs. ${summary.homestayRevenue.toLocaleString('en-IN')}`],
      ['Trekking Revenue', `Rs. ${summary.trekkingRevenue.toLocaleString('en-IN')}`],
      ['Total Expenses', `Rs. ${summary.totalExpenses.toLocaleString('en-IN')}`],
      ['Total Refunds', `Rs. ${summary.totalRefunds.toLocaleString('en-IN')}`],
      ['Net Profit / Surplus', `Rs. ${summary.netProfit.toLocaleString('en-IN')}`],
    ];
    let y = 148;
    rows.forEach(([label, val]) => {
      doc.font('Helvetica').fontSize(11).text(label, 50, y);
      doc.font('Helvetica-Bold').text(val, 350, y, { align: 'right', width: 195 });
      y += 24;
    });

    doc.end();
  });
}

module.exports = { generateInvoicePdfBuffer, generateFinancialReportPdfBuffer };
