import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice, Customer, InvoiceItem } from '@/types/invoice';
import { formatCurrency, formatDate, numberToWords } from './calculations';

export const generateInvoicePDF = (
  invoice: Invoice,
  customer: Customer,
  items: InvoiceItem[]
): void => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;

  // Header
  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, pageWidth, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('TAX INVOICE', pageWidth / 2, 20, { align: 'center' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.invoice_number, pageWidth / 2, 30, { align: 'center' });

  // Company Info (Left)
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Your Company Name', 14, 55);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('123 Business Street', 14, 62);
  doc.text('City, State 123456', 14, 68);
  doc.text('GSTIN: 29AABCU9603R1ZM', 14, 74);
  doc.text('Email: info@yourcompany.com', 14, 80);

  // Invoice Details (Right)
  doc.setFontSize(10);
  doc.text(`Invoice Date: ${formatDate(invoice.invoice_date)}`, pageWidth - 14, 55, { align: 'right' });
  doc.text(`Due Date: ${formatDate(invoice.due_date)}`, pageWidth - 14, 62, { align: 'right' });
  doc.text(`Status: ${invoice.status}`, pageWidth - 14, 69, { align: 'right' });

  // Bill To Section
  doc.setFillColor(243, 244, 246);
  doc.rect(14, 88, pageWidth - 28, 35, 'F');

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Bill To:', 18, 97);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(customer.name, 18, 105);
  if (customer.billing_address) {
    const addressLines = doc.splitTextToSize(customer.billing_address, 80);
    doc.text(addressLines, 18, 112);
  }
  if (customer.gstin) {
    doc.text(`GSTIN: ${customer.gstin}`, 18, 119);
  }

  // Items Table
  const tableData = items.map((item, index) => [
    index + 1,
    item.description,
    item.hsn_code || '-',
    item.quantity.toString(),
    formatCurrency(item.unit_price),
    `${item.gst_rate}%`,
    formatCurrency(item.cgst_amount + item.sgst_amount + item.igst_amount),
    formatCurrency(item.quantity * item.unit_price + item.cgst_amount + item.sgst_amount + item.igst_amount),
  ]);

  autoTable(doc, {
    startY: 130,
    head: [['#', 'Description', 'HSN', 'Qty', 'Rate', 'GST%', 'Tax', 'Amount']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [99, 102, 241],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 50 },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 15, halign: 'center' },
      4: { cellWidth: 25, halign: 'right' },
      5: { cellWidth: 15, halign: 'center' },
      6: { cellWidth: 25, halign: 'right' },
      7: { cellWidth: 25, halign: 'right' },
    },
  });

  // Get the final Y position after the table
  const finalY = (doc as any).lastAutoTable.finalY + 10;

  // Totals Section
  const totalsX = pageWidth - 80;
  doc.setFontSize(10);
  doc.text('Subtotal:', totalsX, finalY);
  doc.text(formatCurrency(invoice.subtotal), pageWidth - 14, finalY, { align: 'right' });

  if (invoice.cgst_total > 0) {
    doc.text('CGST:', totalsX, finalY + 7);
    doc.text(formatCurrency(invoice.cgst_total), pageWidth - 14, finalY + 7, { align: 'right' });
    doc.text('SGST:', totalsX, finalY + 14);
    doc.text(formatCurrency(invoice.sgst_total), pageWidth - 14, finalY + 14, { align: 'right' });
  }

  if (invoice.igst_total > 0) {
    doc.text('IGST:', totalsX, finalY + 7);
    doc.text(formatCurrency(invoice.igst_total), pageWidth - 14, finalY + 7, { align: 'right' });
  }

  doc.setDrawColor(99, 102, 241);
  doc.line(totalsX, finalY + 20, pageWidth - 14, finalY + 20);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Grand Total:', totalsX, finalY + 28);
  doc.text(formatCurrency(invoice.grand_total), pageWidth - 14, finalY + 28, { align: 'right' });

  // Amount in Words
  doc.setFontSize(9);
  doc.setFont('helvetica', 'italic');
  const amountInWords = numberToWords(invoice.grand_total);
  const wordsLines = doc.splitTextToSize(`Amount in Words: ${amountInWords}`, pageWidth - 28);
  doc.text(wordsLines, 14, finalY + 40);

  // Notes Section
  if (invoice.notes) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Notes:', 14, finalY + 55);
    doc.setFont('helvetica', 'normal');
    const notesLines = doc.splitTextToSize(invoice.notes, pageWidth - 28);
    doc.text(notesLines, 14, finalY + 62);
  }

  // Payment Terms
  if (invoice.payment_terms) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Payment Terms:', 14, finalY + 80);
    doc.setFont('helvetica', 'normal');
    const termsLines = doc.splitTextToSize(invoice.payment_terms, pageWidth - 28);
    doc.text(termsLines, 14, finalY + 87);
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text('Thank you for your business!', pageWidth / 2, doc.internal.pageSize.height - 10, { align: 'center' });

  // Save the PDF
  doc.save(`${invoice.invoice_number}.pdf`);
};
