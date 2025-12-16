import { InvoiceItem } from '@/types/invoice';

export const calculateItemTotals = (
  quantity: number,
  unitPrice: number,
  gstRate: number,
  isIntraState: boolean = true
): {
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
} => {
  const baseAmount = quantity * unitPrice;
  const gstAmount = (baseAmount * gstRate) / 100;

  if (isIntraState) {
    // CGST + SGST for intra-state transactions
    const halfGst = gstAmount / 2;
    return {
      cgst_amount: Math.round(halfGst * 100) / 100,
      sgst_amount: Math.round(halfGst * 100) / 100,
      igst_amount: 0,
      total_amount: Math.round((baseAmount + gstAmount) * 100) / 100,
    };
  } else {
    // IGST for inter-state transactions
    return {
      cgst_amount: 0,
      sgst_amount: 0,
      igst_amount: Math.round(gstAmount * 100) / 100,
      total_amount: Math.round((baseAmount + gstAmount) * 100) / 100,
    };
  }
};

export const calculateInvoiceTotals = (items: InvoiceItem[]) => {
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0
  );
  const cgst_total = items.reduce((sum, item) => sum + item.cgst_amount, 0);
  const sgst_total = items.reduce((sum, item) => sum + item.sgst_amount, 0);
  const igst_total = items.reduce((sum, item) => sum + item.igst_amount, 0);
  const total_tax = cgst_total + sgst_total + igst_total;
  const grand_total = subtotal + total_tax;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    cgst_total: Math.round(cgst_total * 100) / 100,
    sgst_total: Math.round(sgst_total * 100) / 100,
    igst_total: Math.round(igst_total * 100) / 100,
    total_tax: Math.round(total_tax * 100) / 100,
    grand_total: Math.round(grand_total * 100) / 100,
  };
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const numberToWords = (num: number): string => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (num === 0) return 'Zero';

  const convertLessThanThousand = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convertLessThanThousand(n % 100) : '');
  };

  const intPart = Math.floor(num);
  const decimalPart = Math.round((num - intPart) * 100);

  let result = '';

  if (intPart >= 10000000) {
    result += convertLessThanThousand(Math.floor(intPart / 10000000)) + ' Crore ';
    num = intPart % 10000000;
  }

  if (intPart >= 100000) {
    result += convertLessThanThousand(Math.floor((intPart % 10000000) / 100000)) + ' Lakh ';
    num = intPart % 100000;
  }

  if (intPart >= 1000) {
    result += convertLessThanThousand(Math.floor((intPart % 100000) / 1000)) + ' Thousand ';
    num = intPart % 1000;
  }

  result += convertLessThanThousand(intPart % 1000);

  result = result.trim() + ' Rupees';

  if (decimalPart > 0) {
    result += ' and ' + convertLessThanThousand(decimalPart) + ' Paise';
  }

  return result + ' Only';
};
