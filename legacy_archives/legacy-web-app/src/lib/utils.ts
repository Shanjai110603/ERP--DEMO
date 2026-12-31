import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format number into Indian currency format: ₹1,23,456.78
 */
export function formatCurrency(amount: number | string | { toString(): string } | null | undefined): string {
  if (amount === null || amount === undefined) return '₹0.00';
  const val = typeof amount === 'number' ? amount : parseFloat(amount.toString());
  if (isNaN(val)) return '₹0.00';

  const isNegative = val < 0;
  const absVal = Math.abs(val);

  const parts = absVal.toFixed(2).split('.');
  let intPart = parts[0] || '0';
  const decPart = parts[1] || '00';

  // Indian number grouping: last 3 digits, then groups of 2 digits
  let lastThree = intPart.substring(intPart.length - 3);
  const otherNumbers = intPart.substring(0, intPart.length - 3);
  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }
  const formattedInt = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;

  return `${isNegative ? '-' : ''}₹${formattedInt}.${decPart}`;
}

/**
 * Format quantity with thousand separators
 */
export function formatQty(qty: number | string | { toString(): string } | null | undefined, unit: string = ''): string {
  if (qty === null || qty === undefined) return `0 ${unit}`.trim();
  const val = typeof qty === 'number' ? qty : parseFloat(qty.toString());
  if (isNaN(val)) return `0 ${unit}`.trim();

  const formatted = new Intl.NumberFormat('en-IN').format(val);
  return unit ? `${formatted} ${unit}` : formatted;
}

/**
 * Format date for display in DD/MM/YYYY or readable format
 */
export function formatDate(date: Date | string | null | undefined, includeTime: boolean = false): string {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  if (includeTime) {
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }
  return `${day}/${month}/${year}`;
}

/**
 * Convert numerical currency amount into Indian English Words (Rupees ... Only)
 */
export function numberToWordsINR(num: number | string | { toString(): string } | null | undefined): string {
  if (num === null || num === undefined) return 'Zero Rupees Only';
  const val = typeof num === 'number' ? num : parseFloat(num.toString());
  if (isNaN(val) || val === 0) return 'Zero Rupees Only';

  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertSection(n: number): string {
    let str = '';
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      str += ones[n] + ' ';
    }
    return str.trim();
  }

  const absVal = Math.abs(val);
  const rupees = Math.floor(absVal);
  const paise = Math.round((absVal - rupees) * 100);

  let result = '';
  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const hundred = rupees % 1000;

  if (crore > 0) result += convertSection(crore) + ' Crore ';
  if (lakh > 0) result += convertSection(lakh) + ' Lakh ';
  if (thousand > 0) result += convertSection(thousand) + ' Thousand ';
  if (hundred > 0) result += convertSection(hundred) + ' ';

  result = (result.trim() || 'Zero') + ' Rupees';

  if (paise > 0) {
    result += ' and ' + convertSection(paise) + ' Paise';
  }

  result += ' Only';
  return (val < 0 ? 'Minus ' : '') + result.replace(/\s+/g, ' ');
}


