import { jsPDF } from 'jspdf';

const PDF_PREFIX = {
  NGN: 'NGN ',
  USD: '$',
  GBP: 'GBP ',
  EUR: 'EUR ',
  CAD: 'CA$',
  GHS: 'GHS ',
  KES: 'KES ',
  ZAR: 'ZAR ',
};

export function downloadInvoicePdf(invoice, business, currencyOpts = {}) {
  const {
    displayCurrency = business?.currency || 'USD',
    convertAmount = (v) => Number(v || 0),
  } = currencyOpts;

  const prefix = PDF_PREFIX[displayCurrency] || `${displayCurrency} `;
  const formatPdfMoney = (val) => {
    const num = convertAmount(val);
    return `${prefix}${Number(num || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;

  // Header Bar
  doc.setFillColor(16, 24, 40);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(business?.name || 'Charlex Flow Business', margin, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  const subLine = [business?.email, business?.phone].filter(Boolean).join('  |  ');
  if (subLine) doc.text(subLine, margin, 62);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('INVOICE', pageWidth - margin, 42, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${invoice.invoiceNumber} (${displayCurrency})`, pageWidth - margin, 62, {
    align: 'right',
  });

  // Meta Section
  let y = 128;
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('BILL TO', margin, y);
  doc.text('INVOICE DETAILS', pageWidth - 220, y);

  y += 16;
  doc.setTextColor(16, 24, 40);
  doc.setFontSize(11);
  doc.text(invoice.customerName, margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  if (invoice.customerEmail) doc.text(invoice.customerEmail, margin, y + 16);
  if (invoice.customerAddress) {
    const addrLines = doc.splitTextToSize(invoice.customerAddress, 240);
    doc.text(addrLines, margin, y + 32);
  }

  const issueStr = new Date(invoice.issueDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const dueStr = new Date(invoice.dueDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const statusLabel = (invoice.status || 'unpaid').toUpperCase();

  doc.setTextColor(71, 85, 105);
  doc.text(`Issue Date: ${issueStr}`, pageWidth - 220, y);
  doc.text(`Due Date: ${dueStr}`, pageWidth - 220, y + 16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 24, 40);
  doc.text(`Status: ${statusLabel}`, pageWidth - 220, y + 32);

  // Table Header
  y = 228;
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, pageWidth - margin * 2, 28, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y + 28, pageWidth - margin, y + 28);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('ITEM DESCRIPTION', margin + 10, y + 18);
  doc.text('QTY', pageWidth - 230, y + 18, { align: 'right' });
  doc.text('UNIT PRICE', pageWidth - 140, y + 18, { align: 'right' });
  doc.text('AMOUNT', pageWidth - margin - 10, y + 18, { align: 'right' });

  y += 44;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(16, 24, 40);

  for (const item of invoice.items || []) {
    doc.text(String(item.description || ''), margin + 10, y);
    doc.text(String(item.quantity || 1), pageWidth - 230, y, { align: 'right' });
    doc.text(formatPdfMoney(item.unitPrice), pageWidth - 140, y, { align: 'right' });
    doc.text(formatPdfMoney(item.lineTotal), pageWidth - margin - 10, y, { align: 'right' });

    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y + 10, pageWidth - margin, y + 10);
    y += 28;
  }

  // Totals
  y += 16;
  const labelX = pageWidth - 205;
  const valX = pageWidth - margin - 10;

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal', labelX, y);
  doc.setTextColor(16, 24, 40);
  doc.text(formatPdfMoney(invoice.subtotal), valX, y, { align: 'right' });

  if (invoice.discount > 0) {
    y += 20;
    doc.setTextColor(71, 85, 105);
    doc.text('Discount', labelX, y);
    doc.setTextColor(16, 24, 40);
    doc.text(`-${formatPdfMoney(invoice.discount)}`, valX, y, { align: 'right' });
  }

  y += 24;
  doc.setDrawColor(203, 213, 225);
  doc.line(labelX, y - 10, pageWidth - margin, y - 10);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(16, 24, 40);
  doc.text('Total Due', labelX, y + 4);
  doc.setTextColor(56, 103, 255);
  doc.text(formatPdfMoney(invoice.totalAmount), valX, y + 4, { align: 'right' });

  if (invoice.notes) {
    y += 48;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('NOTES', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(doc.splitTextToSize(invoice.notes, pageWidth - margin * 2), margin, y + 16);
  }

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated via Charlex Flow · ${business?.address || 'Thank you for your business.'}`,
    margin,
    doc.internal.pageSize.getHeight() - 36
  );

  doc.save(`${invoice.invoiceNumber}-${displayCurrency}.pdf`);
}
